const fs = require('fs');

const categories = ['Technology', 'Science', 'Business', 'Health', 'Sports', 'Politics', 'Entertainment', 'Education', 'Travel', 'Food'];
const authors = ['Alice Chen', 'Bob Martinez', 'Carol Johnson', 'David Kim', 'Emma Wilson', 'Frank Brown', 'Grace Lee', 'Henry Davis', 'Irene Patel', 'Jack Thompson', 'Karen White', 'Leo Garcia'];
const statuses = ['Published', 'Draft', 'Archived'];
const topics = {
  Technology: ['AI Revolution', 'Cloud Computing Trends', 'Cybersecurity Alert', 'New Smartphone Launch', 'Blockchain Update', 'Quantum Computing Breakthrough', 'Open Source Movement', '5G Expansion', 'Robotics Innovation', 'Tech Layoffs Analysis'],
  Science: ['Mars Mission Update', 'Climate Change Study', 'Gene Therapy Advance', 'Ocean Discovery', 'Asteroid Detection', 'Fusion Energy Progress', 'New Species Found', 'Vaccine Research', 'Space Telescope Data', 'Earthquake Prediction Model'],
  Business: ['Market Rally Continues', 'Startup Funding Round', 'Merger Announcement', 'Earnings Beat Estimates', 'Supply Chain Recovery', 'IPO Filing', 'Retail Sales Surge', 'Inflation Impact Report', 'Remote Work Policy', 'Trade Deal Signed'],
  Health: ['Mental Health Awareness', 'New Drug Approval', 'Fitness Trends Report', 'Nutrition Study Results', 'Hospital Innovation', 'Pandemic Preparedness', 'Sleep Research Findings', 'Allergy Season Forecast', 'Telehealth Expansion', 'Wellness Program Launch'],
  Sports: ['Championship Recap', 'Transfer Window Update', 'Olympic Preparations', 'Record-Breaking Performance', 'Injury Report', 'Draft Day Analysis', 'Stadium Renovation', 'Coaching Change', 'Rivalry Match Preview', 'Youth Academy Success'],
  Politics: ['Election Results', 'Policy Reform Debate', 'International Summit', 'Budget Proposal', 'Legislative Vote', 'Diplomatic Relations', 'Campaign Trail Update', 'Regulatory Change', 'Census Data Review', 'Town Hall Highlights'],
  Entertainment: ['Box Office Hit', 'Album Release Review', 'Streaming Wars Update', 'Award Show Recap', 'Celebrity Interview', 'Festival Lineup', 'Book Adaptation News', 'Gaming Industry Trend', 'Concert Tour Dates', 'Viral Moment Analysis'],
  Education: ['University Rankings', 'EdTech Innovation', 'Student Loan Update', 'Curriculum Reform', 'Scholarship Program', 'Online Learning Growth', 'Teacher Shortage Crisis', 'STEM Initiative', 'Study Abroad Trends', 'Literacy Campaign'],
  Travel: ['Destination Guide', 'Airline Route Launch', 'Hotel Industry Rebound', 'Travel Advisory Update', 'Eco-Tourism Growth', 'Cruise Season Preview', 'Visa Policy Change', 'Budget Travel Tips', 'Adventure Tourism Boom', 'Airport Expansion'],
  Food: ['Restaurant Review', 'Recipe Trend Analysis', 'Food Safety Alert', 'Farm-to-Table Movement', 'Wine Region Spotlight', 'Street Food Festival', 'Organic Market Growth', 'Cooking Show Debut', 'Food Delivery Shift', 'Sustainability in Dining'],
};

function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randDate() {
  const start = new Date(2023, 0, 1);
  const end = new Date(2025, 11, 31);
  const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return d.toISOString().split('T')[0];
}

const header = 'Title,Author,Category,Status,Views,Shares,Comments,Rating,Word Count,Published Date';
const rows = [header];

for (let i = 0; i < 500; i++) {
  const cat = rand(categories);
  const title = rand(topics[cat]).replace(/,/g, ' ');
  const author = rand(authors);
  const status = rand(statuses);
  const views = randInt(100, 150000);
  const shares = randInt(0, Math.floor(views * 0.3));
  const comments = randInt(0, Math.floor(views * 0.05));
  const rating = (Math.random() * 3 + 2).toFixed(1);
  const wordCount = randInt(300, 5000);
  const date = randDate();

  rows.push(`"${title}","${author}","${cat}","${status}",${views},${shares},${comments},${rating},${wordCount},${date}`);
}

fs.writeFileSync('/home/user/Claude-Test-20260208/sample_articles.csv', rows.join('\n'));
console.log('Generated 500 articles');
