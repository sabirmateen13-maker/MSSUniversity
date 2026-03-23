const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware to parse JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Create data directory if it doesn't exist
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

// Path to submissions file
const submissionsFile = path.join(dataDir, 'submissions.json');

// Function to read all submissions
function readSubmissions() {
    try {
        if (fs.existsSync(submissionsFile)) {
            const data = fs.readFileSync(submissionsFile, 'utf8');
            return JSON.parse(data);
        }
        return [];
    } catch (error) {
        console.error('Error reading submissions:', error);
        return [];
    }
}

// Function to save submissions
function saveSubmissions(submissions) {
    try {
        fs.writeFileSync(submissionsFile, JSON.stringify(submissions, null, 2));
        return true;
    } catch (error) {
        console.error('Error saving submissions:', error);
        return false;
    }
}

// API endpoint to submit form data
app.post('/api/submit', (req, res) => {
    const formData = req.body;
    
    // Add metadata
    formData.submittedAt = new Date().toISOString();
    formData.ip = req.ip;
    
    // Read existing submissions
    const submissions = readSubmissions();
    
    // Add new submission
    submissions.push(formData);
    
    // Save back to file
    const saved = saveSubmissions(submissions);
    
    if (saved) {
        console.log(`New submission received from ${formData.name || 'Anonymous'}`);
        res.json({ 
            success: true, 
            message: 'Your information has been saved successfully!',
            data: formData
        });
    } else {
        res.status(500).json({ 
            success: false, 
            message: 'Error saving your information. Please try again.' 
        });
    }
});

// API endpoint to view all submissions (optional - for admin)
app.get('/api/submissions', (req, res) => {
    const submissions = readSubmissions();
    res.json(submissions);
});

// API endpoint to view submissions by type
app.get('/api/submissions/:type', (req, res) => {
    const submissions = readSubmissions();
    const filtered = submissions.filter(s => s.formType === req.params.type);
    res.json(filtered);
});

// Start the server
app.listen(PORT, () => {
    console.log(`\n=================================`);
    console.log(`🚀 Server is running!`);
    console.log(`=================================`);
    console.log(`📱 View your website: http://localhost:${PORT}`);
    console.log(`📊 View all submissions: http://localhost:${PORT}/api/submissions`);
    console.log(`📝 Contact form submissions: http://localhost:${PORT}/api/submissions/contact`);
    console.log(`💬 Blog comment submissions: http://localhost:${PORT}/api/submissions/blog_comment`);
    console.log(`=================================`);
    console.log(`Press Ctrl+C to stop the server\n`);
});