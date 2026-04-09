const fs = require('fs');
const path = require('path');

const courseHtml = fs.readFileSync(path.join(__dirname, 'course.html'), 'utf-8');

function extractBlock(html, markerStart, markerEnd) {
    const startIndex = html.indexOf(markerStart);
    if(startIndex === -1) return '';
    const endIndex = html.indexOf(markerEnd, startIndex);
    if(endIndex === -1) return html.substring(startIndex);
    return html.substring(startIndex, endIndex + markerEnd.length);
}

function processPage(titleHero, titleSection, keepClasses) {
    let newHtml = courseHtml;
    
    // Replace titles
    newHtml = newHtml.replace('<h1>Our Courses</h1>', `<h1>${titleHero}</h1>`);
    newHtml = newHtml.replace('<h2><i class="fa fa-graduation-cap"></i> Academic Excellence Programs</h2>', `<h2><i class="fa fa-graduation-cap"></i> ${titleSection}</h2>`);
    
    // Remove search/filter system UI completely to make it a static catalog page
    const filterStart = '<div class="filter-controls"';
    const filterEnd = '</div>';
    let filterIdx = newHtml.indexOf(filterStart);
    if(filterIdx > -1) {
        let afterFilter = newHtml.indexOf(filterEnd, filterIdx);
        newHtml = newHtml.substring(0, filterIdx) + newHtml.substring(afterFilter + filterEnd.length);
    }
    
    // Hide courses not in keepClasses
    const courses = ['ug', 'eng', 'pg'];
    courses.forEach(c => {
        if(!keepClasses.includes(c)) {
            // Remove from grid
            newHtml = newHtml.replace(new RegExp(`<div class="course-col glass-card course-glass filter-item ${c}">[\\s\\S]*?</ul>\\s*</div>`), '');
            // Remove from table rows
            newHtml = newHtml.replace(new RegExp(`<tr class="trow ${c}">[\\s\\S]*?</tr>`, 'g'), '');
        }
    });

    // Clean up javascript filtering code, replace it basically
    newHtml = newHtml.replace(/function filterSelection[\s\S]*?document\.getElementById\('courseSearch'\)[\s\S]*?\}\);/g, '// Filter JS removed for specific sub-page.');

    return newHtml;
}

const ugHtml = processPage('Undergraduate Degrees', 'Undergraduate Programs', ['ug']);
fs.writeFileSync(path.join(__dirname, 'ug-courses.html'), ugHtml);

const pgHtml = processPage('Postgraduate Degrees', 'Postgraduate Programs', ['pg']);
fs.writeFileSync(path.join(__dirname, 'pg-courses.html'), pgHtml);

const engHtml = processPage('School of Engineering', 'Engineering Programs (B.Tech)', ['eng']);
fs.writeFileSync(path.join(__dirname, 'engineering-courses.html'), engHtml);

console.log('Successfully generated subpages.');
