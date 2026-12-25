// All data below is FICTIONAL. Names, companies, clients and numbers are invented for demonstration.
const FIRST = ['Rahul', 'Amit', 'Karan', 'Arjun', 'Rohan', 'Aditya', 'Siddharth', 'Manish', 'Nikhil', 'Deepak', 'Harsh', 'Gaurav', 'Pranav', 'Varun', 'Yash', 'Akash', 'Sachin', 'Rajat', 'Tarun', 'Mohit', 'Kunal', 'Vivek', 'Ishaan', 'Naveen', 'Ankit', 'Shubham', 'Abhishek', 'Ritesh', 'Priya', 'Neha', 'Anjali', 'Pooja', 'Kavya', 'Riya', 'Divya', 'Meera', 'Shruti', 'Ishita', 'Tanvi', 'Ritika', 'Nidhi', 'Swati', 'Aarti', 'Payal', 'Simran', 'Komal', 'Bhavna', 'Pallavi', 'Kriti', 'Sakshi', 'Radhika', 'Aditi', 'Nisha', 'Tanya', 'Jhanvi', 'Mansi', 'Rekha', 'Sonal', 'Vandana', 'Garima'];
const LAST = ['Sharma', 'Verma', 'Patel', 'Mehta', 'Gupta', 'Jain', 'Singh', 'Reddy', 'Nair', 'Iyer', 'Kapoor', 'Joshi', 'Kulkarni', 'Deshmukh', 'Agarwal', 'Bansal', 'Chopra', 'Malhotra', 'Saxena', 'Mishra', 'Tiwari', 'Pandey', 'Yadav', 'Chauhan', 'Bhatt', 'Shah', 'Desai', 'Rao', 'Menon', 'Pillai', 'Banerjee', 'Chatterjee', 'Das', 'Ghosh', 'Khanna', 'Sethi', 'Arora', 'Bhatia', 'Thakur', 'Rathore'];
const COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777', '#0d9488', '#2563eb', '#ea580c'];

const SKILLS = [
  [/frontend|ui developer/i, ['React', 'JavaScript', 'CSS', 'HTML', 'Redux', 'Accessibility', 'Responsive Design']],
  [/backend|node|java|database/i, ['Node.js', 'Express', 'MongoDB', 'REST APIs', 'PostgreSQL', 'Redis', 'Microservices']],
  [/full stack/i, ['React', 'Node.js', 'MongoDB', 'TypeScript', 'REST APIs', 'Docker']],
  [/devops/i, ['Docker', 'AWS', 'CI/CD', 'Kubernetes', 'Linux', 'Terraform']],
  [/mobile/i, ['React Native', 'Flutter', 'Android', 'iOS', 'Firebase']],
  [/security/i, ['OWASP', 'Penetration Testing', 'IAM', 'Encryption', 'Node.js']],
  [/qa|test/i, ['Manual Testing', 'Selenium', 'Postman', 'Jest', 'Cypress', 'Test Planning']],
  [/ui\/ux|graphic|designer/i, ['Figma', 'Photoshop', 'Illustrator', 'Wireframing', 'Prototyping', 'Branding']],
  [/hr|recruiter/i, ['Recruitment', 'Onboarding', 'Payroll', 'Employee Relations', 'Communication']],
  [/seo/i, ['SEO', 'Google Analytics', 'Keyword Research', 'Link Building', 'Search Console']],
  [/social/i, ['Instagram', 'Content Calendar', 'Community Management', 'Canva', 'Analytics']],
  [/performance/i, ['Google Ads', 'Meta Ads', 'A/B Testing', 'Analytics', 'Budgeting']],
  [/video/i, ['Premiere Pro', 'After Effects', 'Motion Graphics', 'Color Grading']],
  [/writer|copy/i, ['Copywriting', 'Storytelling', 'Editing', 'SEO Writing', 'Research']],
  [/sales|business development/i, ['Lead Generation', 'CRM', 'Negotiation', 'Presentations', 'Client Handling']],
  [/analyst/i, ['Requirement Analysis', 'SQL', 'Excel', 'Documentation', 'User Stories']],
  [/manager|lead|director|founder|ceo|cto/i, ['Leadership', 'Planning', 'Stakeholder Management', 'Agile', 'Risk Management']],
];

// team template: [designation, department, count, role, fixedNames[]]
const COMPANIES = [
  {
    profile: { foundedYear: 2014, ceoName: "Vikram Malhotra", tagline: "Software that moves businesses forward.", workCulture: `At TechNova we run on ownership and clear communication. Teams are small and cross-functional, every sprint ends with a demo and a retrospective, and mentoring is part of every senior engineer's job. We follow a 5-day week with flexible start times, a learning budget for every employee, and blameless post-mortems when something breaks.`, coreValues: ["Client first", "Ownership", "Quality over speed", "Continuous learning", "Transparency"], services: ["Web application development", "Mobile apps (iOS / Android)", "Enterprise software", "UI/UX design", "Cloud and DevOps", "QA and testing"], "headquarters": {"city": "Indore", "state": "Madhya Pradesh", "country": "India"}, "locations": ["Indore (HQ)", "Bengaluru", "Pune"], "sizeRange": "11-50", "technologies": ["MERN Stack", "React", "Node.js", "MongoDB", "Java", "AWS", "Flutter"], "workMode": "Hybrid", "benefits": ["Health insurance", "Learning budget", "12 casual + 10 sick + 15 earned leaves", "Flexible start time", "Annual Day and team outings"], "leadership": [{"name": "Vikram Malhotra", "role": "Founder & CEO"}, {"name": "Sneha Gupta", "role": "Senior Project Manager"}, {"name": "Meera Iyer", "role": "Engineering Manager"}], "careersUrl": "https://technova.demo/careers", "socialLinks": {"linkedin": "https://linkedin.com/company/technova-demo", "twitter": "", "other": ""}, "milestones": [{"year": 2014, "text": "TechNova founded in Indore"}, {"year": 2018, "text": "Crossed 25 clients"}, {"year": 2022, "text": "Opened Bengaluru and Pune offices"}, {"year": 2025, "text": "Launched mobile and cloud practice"}], "hiring": true },
    slug: 'technova', name: 'TechNova Solutions', industry: 'IT Services', location: 'Indore, India', color: '#4f46e5', domain: 'technova.demo',
    description: 'Full-service IT services company building web, mobile and enterprise software for clients across India. (Fictional demo company)',
    departments: ['Management', 'Development', 'QA', 'Design', 'HR'],
    team: [
      ['Founder & CEO', 'Management', 1, 'admin', ['Vikram Malhotra']],
      ['Senior Project Manager', 'Management', 1, 'manager', ['Sneha Gupta']],
      ['Project Manager', 'Management', 1, 'manager', ['Arjun Nair']],
      ['Engineering Manager', 'Development', 1, 'manager', ['Meera Iyer']],
      ['HR Manager', 'HR', 1, 'manager', ['Priya Verma']],
      ['Frontend Developer', 'Development', 4, 'employee', ['Rahul Sharma']],
      ['Backend Developer', 'Development', 4, 'employee', ['Amit Patel']],
      ['Full Stack Developer', 'Development', 2, 'employee', []],
      ['Mobile Developer', 'Development', 2, 'employee', []],
      ['DevOps Engineer', 'Development', 1, 'employee', []],
      ['QA Engineer', 'QA', 3, 'employee', ['Karan Mehta']],
      ['UI/UX Designer', 'Design', 2, 'employee', ['Neha Jain']],
      ['Business Analyst', 'Management', 1, 'employee', []],
      ['HR Executive', 'HR', 2, 'employee', []],
    ],
    projects: [
      ['E-Commerce Platform', 'FashionKart', 'In Progress', '2026-09-15', '2027-01-25', 'High', 1800000, ['Login', 'Registration', 'Product listing', 'Shopping cart', 'Payment integration', 'Order tracking', 'Admin dashboard', 'Wishlist'], 'Online fashion marketplace with catalogue, cart, payments and order tracking.'],
      ['Hospital Management System', 'CarePlus Healthcare', 'Review', '2026-08-01', '2027-01-15', 'Critical', 2400000, ['Patient registration', 'Appointment booking', 'Doctor dashboard', 'Billing', 'Pharmacy stock', 'Lab reports', 'Role access'], 'Hospital software for patients, doctors, billing and pharmacy.'],
      ['Food Delivery Application', 'QuickBite', 'Planning', '2026-12-10', '2027-02-10', 'High', 1500000, ['Restaurant listing', 'Menu management', 'Cart & checkout', 'Live order tracking', 'Delivery partner app', 'Ratings'], 'Customer and delivery-partner apps for a regional food delivery startup.'],
      ['Learning Management System', 'EduSmart', 'Completed', '2026-06-01', '2026-11-30', 'Medium', 1200000, ['Course catalogue', 'Video lessons', 'Quizzes', 'Certificates', 'Student progress', 'Instructor panel'], 'LMS with courses, quizzes and certificates. Delivered and live.'],
      ['Mobile Banking App', 'UrbanTrust Bank', 'In Progress', '2026-10-05', '2027-03-20', 'Critical', 3200000, ['Onboarding KYC', 'Account overview', 'Fund transfer', 'Bill payments', 'Card controls', 'Notifications', 'Security PIN'], 'Secure retail banking app for iOS and Android.'],
      ['Logistics Tracking Portal', 'SwiftMove Logistics', 'On Hold', '2026-10-20', '2027-02-28', 'Medium', 1400000, ['Shipment booking', 'Live tracking', 'Driver app', 'Invoice generation', 'Reports'], 'Fleet and shipment tracking portal. Paused pending client budget approval.'],
      ['Inventory Management System', 'BrightMart Retail', 'In Progress', '2026-09-01', '2026-12-28', 'High', 900000, ['Stock entry', 'Supplier orders', 'Barcode scanning', 'Low stock alerts', 'Sales reports', 'User roles'], 'Multi-store inventory and purchase management.'],
    ],
    meetings: ['Daily Stand-up', 'Sprint Planning', 'Sprint Retrospective', 'Client Review - FashionKart', 'Design Review', 'Quarterly Planning', 'HR Policy Briefing'],
  },
  {
    profile: { foundedYear: 2017, ceoName: "Ananya Kapoor", tagline: "Ideas that get noticed.", workCulture: `PixelCraft is a creative studio where ideas are welcome from every desk. We hold weekly creative reviews, celebrate experiments that fail fast, and keep campaign deadlines realistic so nobody burns out. Work-from-home Fridays, a creator budget for courses and a strong culture of honest feedback.`, coreValues: ["Creativity", "Honest feedback", "Data-backed decisions", "Work-life balance", "Client trust"], services: ["Brand strategy and identity", "SEO and content marketing", "Social media management", "Performance marketing (ads)", "Video production", "Website design"], "headquarters": {"city": "Pune", "state": "Maharashtra", "country": "India"}, "locations": ["Pune (HQ)", "Mumbai"], "sizeRange": "11-50", "technologies": ["Figma", "Google Ads", "Meta Ads", "WordPress", "Adobe Creative Suite", "Google Analytics"], "workMode": "Hybrid", "benefits": ["Health insurance", "Creator course budget", "Work-from-home Fridays", "Birthday leave"], "leadership": [{"name": "Ananya Kapoor", "role": "Founder & Creative Director"}, {"name": "Isha Kulkarni", "role": "Campaign Project Manager"}], "careersUrl": "https://pixelcraft.demo/careers", "socialLinks": {"linkedin": "https://linkedin.com/company/pixelcraft-demo", "twitter": "", "other": ""}, "milestones": [{"year": 2017, "text": "PixelCraft founded in Pune"}, {"year": 2020, "text": "Started performance marketing"}, {"year": 2024, "text": "Opened Mumbai studio"}], "hiring": true },
    slug: 'pixelcraft', name: 'PixelCraft Digital', industry: 'Digital Marketing', location: 'Pune, India', color: '#db2777', domain: 'pixelcraft.demo',
    description: 'Creative digital marketing agency specialising in branding, SEO, social media and performance campaigns. (Fictional demo company)',
    departments: ['Management', 'Marketing', 'Design', 'Content', 'Sales'],
    team: [
      ['Founder & Creative Director', 'Management', 1, 'admin', ['Ananya Kapoor']],
      ['Campaign Project Manager', 'Management', 1, 'manager', ['Isha Kulkarni']],
      ['Marketing Manager', 'Marketing', 1, 'manager', ['Rohan Deshmukh']],
      ['Content Manager', 'Content', 1, 'manager', ['Tanvi Joshi']],
      ['SEO Specialist', 'Marketing', 2, 'employee', []],
      ['Social Media Executive', 'Marketing', 2, 'employee', []],
      ['Performance Marketer', 'Marketing', 1, 'employee', []],
      ['Graphic Designer', 'Design', 3, 'employee', []],
      ['Video Editor', 'Design', 1, 'employee', []],
      ['Content Writer', 'Content', 3, 'employee', []],
      ['Sales Executive', 'Sales', 3, 'employee', []],
      ['Business Development Executive', 'Sales', 1, 'employee', []],
    ],
    projects: [
      ['Brand Relaunch Campaign', 'Bloom Organics', 'In Progress', '2026-10-15', '2027-01-10', 'High', 650000, ['Brand story', 'Launch teaser', 'Instagram reels', 'Email newsletter', 'Landing page', 'Press release'], 'Complete brand refresh and 360 degree launch for an organic food brand.'],
      ['SEO Overhaul', 'Nirvana Travels', 'In Progress', '2026-11-01', '2027-01-31', 'Medium', 320000, ['Keyword research', 'Technical audit', 'On-page fixes', 'Blog strategy', 'Backlink outreach', 'Monthly report'], 'Six-month SEO program to double organic traffic.'],
      ['Social Media Calendar Q1', 'FitNation Gyms', 'Planning', '2026-12-15', '2027-01-05', 'Medium', 180000, ['Content themes', 'Reel scripts', 'Post designs', 'Influencer shoutouts', 'Community replies'], 'Quarterly social plan for a chain of fitness studios.'],
      ['Website Redesign', 'Urban Brew Cafe', 'Review', '2026-09-20', '2026-12-30', 'High', 420000, ['Homepage design', 'Menu pages', 'Online ordering', 'Photography', 'Copywriting', 'Site speed'], 'New website with online ordering for a cafe chain.'],
      ['Product Launch Video Series', 'Zenith Gadgets', 'In Progress', '2026-11-10', '2027-02-14', 'High', 780000, ['Script writing', 'Storyboard', 'Product shoot', 'Video editing', 'Motion graphics', 'YouTube optimisation'], 'Five-part video series for a smart gadget launch.'],
      ['Festive Sale Campaign', 'Mehta Jewellers', 'Completed', '2026-09-25', '2026-11-12', 'Medium', 350000, ['Festive creatives', 'Google Ads', 'WhatsApp campaign', 'Store banners', 'Offer landing page'], 'Diwali sale campaign. Closed with 3.2x ROAS.'],
      ['Influencer Program', 'GlowUp Cosmetics', 'Planning', '2026-12-12', '2027-03-01', 'Low', 500000, ['Influencer shortlist', 'Contract & briefs', 'Content approvals', 'Tracking links', 'Performance report'], 'Micro-influencer ambassador program.'],
    ],
    meetings: ['Weekly Marketing Sync', 'Creative Review', 'Client Call - Bloom Organics', 'Campaign Planning', 'Content Calendar Review', 'Sales Pipeline Review', 'All-Hands'],
  },
  {
    profile: { foundedYear: 2012, ceoName: "Sandeep Rao", tagline: "Engineering products that scale.", workCulture: `CodeBridge is an engineering-led company: code reviews are mandatory, documentation is part of 'done', and security is everyone's job. Engineers choose their tools, give tech talks every month, and rotate on-call fairly. Remote-friendly with core overlap hours and a yearly hack-week.`, coreValues: ["Engineering excellence", "Security by default", "Open communication", "Fair play", "Customer obsession"], services: ["Payment and fintech platforms", "SaaS and CRM products", "IoT and energy dashboards", "Healthtech applications", "Analytics platforms", "API and SDK development"], "headquarters": {"city": "Bengaluru", "state": "Karnataka", "country": "India"}, "locations": ["Bengaluru (HQ)", "Hyderabad", "Remote"], "sizeRange": "11-50", "technologies": ["Node.js", "React", "PostgreSQL", "Kafka", "Kubernetes", "AWS", "Python"], "workMode": "Remote", "benefits": ["Health insurance", "Remote work setup allowance", "Yearly hack-week", "Stock options"], "leadership": [{"name": "Sandeep Rao", "role": "CTO & Co-founder"}, {"name": "Divya Reddy", "role": "Delivery Manager"}, {"name": "Harish Pillai", "role": "Technical Project Manager"}], "careersUrl": "https://codebridge.demo/careers", "socialLinks": {"linkedin": "https://linkedin.com/company/codebridge-demo", "twitter": "", "other": ""}, "milestones": [{"year": 2012, "text": "CodeBridge founded"}, {"year": 2016, "text": "First fintech product shipped"}, {"year": 2021, "text": "Went remote-first"}, {"year": 2025, "text": "Expanded the platform engineering team"}], "hiring": false },
    slug: 'codebridge', name: 'CodeBridge Technologies', industry: 'Software Development', location: 'Bengaluru, India', color: '#0d9488', domain: 'codebridge.demo',
    description: 'Product engineering company building fintech, healthtech and SaaS platforms for global clients. (Fictional demo company)',
    departments: ['Management', 'Backend', 'Frontend', 'QA', 'HR'],
    team: [
      ['CTO & Co-founder', 'Management', 1, 'admin', ['Sandeep Rao']],
      ['Delivery Manager', 'Management', 1, 'manager', ['Divya Reddy']],
      ['Technical Project Manager', 'Management', 1, 'manager', ['Harish Pillai']],
      ['HR Manager', 'HR', 1, 'manager', ['Lakshmi Menon']],
      ['Backend Developer', 'Backend', 5, 'employee', []],
      ['Node.js Developer', 'Backend', 2, 'employee', []],
      ['Database Engineer', 'Backend', 1, 'employee', []],
      ['Security Engineer', 'Backend', 1, 'employee', []],
      ['Frontend Developer', 'Frontend', 5, 'employee', []],
      ['QA Engineer', 'QA', 3, 'employee', []],
      ['Automation Test Engineer', 'QA', 1, 'employee', []],
      ['HR Executive', 'HR', 1, 'employee', []],
      ['Technical Recruiter', 'HR', 1, 'employee', []],
    ],
    projects: [
      ['Payment Gateway API', 'PayEase Fintech', 'In Progress', '2026-10-01', '2027-01-20', 'Critical', 2800000, ['Merchant onboarding', 'Payment intents', 'Webhooks', 'Refunds', 'Settlement reports', 'Fraud rules', 'API keys'], 'PCI-aware payments API with merchant dashboard.'],
      ['CRM Platform', 'SalesForge', 'In Progress', '2026-11-05', '2027-02-25', 'High', 2100000, ['Lead capture', 'Pipeline board', 'Email sync', 'Contact import', 'Sales forecasting', 'Role permissions'], 'SaaS CRM for mid-size sales teams.'],
      ['IoT Energy Dashboard', 'GreenGrid Energy', 'Review', '2026-08-15', '2026-12-31', 'High', 1700000, ['Device registry', 'Live telemetry', 'Alerts engine', 'Usage charts', 'Billing export'], 'Real-time smart-meter dashboard.'],
      ['Mobile Banking SDK', 'NorthStar Bank', 'Planning', '2026-12-08', '2027-03-15', 'Critical', 3000000, ['SDK architecture', 'Auth module', 'Biometric login', 'Transactions API', 'Sample app', 'Developer docs'], 'Embeddable banking SDK for partner apps.'],
      ['Telemedicine App', 'HealthBridge', 'In Progress', '2026-10-25', '2027-02-05', 'High', 1900000, ['Doctor onboarding', 'Video consultation', 'E-prescriptions', 'Payments', 'Patient records', 'Reminders'], 'Video consultation platform for clinics.'],
      ['Analytics Platform', 'DataLeaf', 'In Progress', '2026-09-10', '2027-01-30', 'Medium', 1300000, ['Data connectors', 'Dashboard builder', 'Scheduled reports', 'User access', 'Query engine'], 'Self-serve BI dashboards for SMBs.'],
      ['Booking Engine', 'TravelNest', 'Completed', '2026-05-15', '2026-11-25', 'Medium', 1600000, ['Search & filters', 'Seat selection', 'Payments', 'E-tickets', 'Admin panel', 'Reports'], 'Travel booking engine. Delivered and live.'],
    ],
    meetings: ['Daily Scrum', 'Architecture Review', 'Sprint Demo', 'Client Sync - PayEase', 'Code Quality Workshop', 'Hiring Plan Review', 'Tech Talk Friday'],
  },
];

const TASK_BY_DESIGNATION = [
  [/frontend|ui developer/i, (m) => `${m} UI`],
  [/node|backend|database|java/i, (m) => `${m} API`],
  [/security/i, (m) => `Security review of ${m}`],
  [/full stack/i, (m) => `${m} module (full stack)`],
  [/devops/i, (m) => `CI/CD and deployment for ${m}`],
  [/mobile/i, (m) => `${m} mobile screens`],
  [/automation/i, (m) => `Automate regression tests for ${m}`],
  [/qa/i, (m) => `Test ${m} flow`],
  [/ui\/ux/i, (m) => `Design ${m} screens`],
  [/analyst/i, (m) => `Document requirements for ${m}`],
  [/seo/i, (m) => `SEO work for ${m}`],
  [/social/i, (m) => `Plan social posts for ${m}`],
  [/performance/i, (m) => `Set up paid ads for ${m}`],
  [/graphic/i, (m) => `Design creatives for ${m}`],
  [/video/i, (m) => `Edit video for ${m}`],
  [/writer|copy/i, (m) => `Write copy for ${m}`],
  [/sales|business development/i, (m) => `Client pitch and follow-up for ${m}`],
];

const EXPENSES = [
  ['Client visit cab fare', 'Travel', [800, 3500]], ['Team lunch with client', 'Food', [1500, 6000]], ['Figma annual seat', 'Software', [4000, 9000]],
  ['Airfare for client meeting', 'Travel', [6000, 18000]], ['Online React course', 'Training', [1500, 8000]], ['Monitor stand and keyboard', 'Hardware', [2500, 7000]],
  ['Domain and hosting renewal', 'Software', [1200, 5000]], ['Conference ticket', 'Training', [5000, 15000]], ['Late-night delivery dinner', 'Food', [400, 1200]], ['Co-working day pass', 'Other', [500, 1500]],
];

const ANNOUNCEMENTS = (c, hrName) => [
  ['Year-end holiday calendar published', 'Holiday', `Offices remain closed on 25 December and 1 January. Please plan client deliveries accordingly. Full list is in Documents > Holiday Calendar.`, true],
  ['Republic Day holiday', 'Holiday', 'The office will be closed on 26 January 2027. Enjoy the long weekend!', false],
  ['Updated Work From Home policy', 'Policy', 'Employees can now work from home up to 2 days per week with manager approval. Read the full policy in the Documents section.', true],
  ['Welcome our new joiners', 'New Joiner', `Please join us in welcoming the new members who joined ${c.name} this month. ${hrName} will share the onboarding schedule.`, false],
  ['Annual Day celebration', 'Event', 'Save the date! Annual Day dinner and awards will be held in January. Nominations for Star Performer open next week.', false],
];

const DOCS = [
  ['Employee Handbook', 'Handbook', 'all', 'Welcome, working hours, conduct, benefits and escalation paths.'],
  ['Leave Policy', 'Policy', 'all', 'Casual, sick and earned leave rules, approval flow and carry-forward.'],
  ['Work From Home Policy', 'Policy', 'all', 'Eligibility, approvals, expected availability and security rules.'],
  ['Code of Conduct', 'Policy', 'all', 'Respectful workplace, conflict of interest and reporting concerns.'],
  ['Expense Reimbursement Policy', 'Policy', 'all', 'What can be claimed, limits, receipts and approval timelines.'],
  ['IT Security Guidelines', 'Policy', 'all', 'Passwords, device usage, data handling and incident reporting.'],
  ['New Joiner Onboarding Checklist', 'Handbook', 'all', 'Day-1 to day-30 checklist for new employees and managers.'],
  ['Holiday Calendar 2027', 'Shared', 'all', 'List of company holidays for 2027.'],
  ['Manager Playbook', 'Handbook', 'managers', 'Performance reviews, 1:1 templates and approval responsibilities.'],
  ['Salary Bands and Budget Plan', 'Finance', 'admin', 'Confidential: compensation bands and hiring budget for next quarter.'],
];


// Topic + technology stack per demo project (fictional). Used so every project shows what it is about and what it is built with.
const PROJECT_META = {
  'E-Commerce Platform': ['Retail / E-Commerce Web App', ['React', 'Node.js', 'MongoDB', 'Razorpay', 'AWS S3']],
  'Hospital Management System': ['Healthcare / Hospital ERP', ['React', 'Express', 'PostgreSQL', 'JWT', 'Docker']],
  'Food Delivery Application': ['Food-Tech / On-demand Delivery', ['React Native', 'Node.js', 'MongoDB', 'Socket.IO', 'Google Maps API']],
  'Learning Management System': ['EdTech / Online Learning', ['React', 'Node.js', 'MongoDB', 'AWS S3', 'WebRTC']],
  'Mobile Banking App': ['Banking / Fintech Mobile App', ['Flutter', 'Java Spring Boot', 'PostgreSQL', 'Redis', 'OAuth 2.0']],
  'Logistics Tracking Portal': ['Logistics / Fleet Tracking', ['React', 'Node.js', 'MongoDB', 'Leaflet Maps', 'MQTT']],
  'Inventory Management System': ['Retail / Inventory & Purchase', ['React', 'Express', 'MySQL', 'Barcode Scanner API']],
  'Brand Relaunch Campaign': ['Branding / Marketing Campaign', ['Figma', 'Adobe Illustrator', 'Canva', 'Google Analytics']],
  'SEO Overhaul': ['SEO / Organic Growth', ['Google Search Console', 'Ahrefs', 'Screaming Frog', 'Google Analytics 4']],
  'Social Media Calendar Q1': ['Social Media Marketing', ['Meta Business Suite', 'Canva', 'Buffer', 'Instagram Insights']],
  'Website Redesign': ['Web Design / UI-UX', ['Figma', 'HTML & CSS', 'WordPress', 'Google PageSpeed']],
  'Product Launch Video Series': ['Video Production / Motion Graphics', ['Premiere Pro', 'After Effects', 'DaVinci Resolve', 'YouTube Studio']],
  'Festive Sale Campaign': ['Performance Marketing / Ads', ['Google Ads', 'Meta Ads Manager', 'Mailchimp', 'Google Analytics']],
  'Influencer Program': ['Influencer & Community Marketing', ['Instagram', 'HypeAuditor', 'Notion', 'Google Sheets']],
  'Payment Gateway API': ['Fintech / Payments Infrastructure', ['Node.js', 'Express', 'PostgreSQL', 'Redis', 'Kafka', 'Docker']],
  'CRM Platform': ['SaaS / Sales CRM', ['React', 'Node.js', 'MongoDB', 'GraphQL', 'Elasticsearch']],
  'IoT Energy Dashboard': ['IoT / Smart Energy Monitoring', ['React', 'Node.js', 'InfluxDB', 'MQTT', 'Grafana']],
  'Mobile Banking SDK': ['Fintech / Mobile SDK', ['Kotlin', 'Swift', 'Node.js', 'OAuth 2.0', 'Jest']],
  'Telemedicine App': ['HealthTech / Video Consultation', ['React Native', 'Node.js', 'MongoDB', 'WebRTC', 'Twilio']],
  'Analytics Platform': ['Data / Business Analytics', ['React', 'Node.js', 'PostgreSQL', 'D3.js', 'Redis']],
  'Booking Engine': ['Travel / Online Booking', ['React', 'Node.js', 'MongoDB', 'Stripe', 'Elasticsearch']],
};

// Directory-only profiles of well-known companies. Public information only (no WorkSphere workspace behind them).
// Leadership is as of mid-2026 and may change - the UI tells visitors to verify on the official website.
const REFERENCE_COMPANIES = [
 {
  "slug": "infosys",
  "name": "Infosys",
  "industry": "IT Services",
  "location": "Bengaluru, India",
  "foundedYear": 1981,
  "ceoName": "Salil Parekh",
  "tagline": "Digital services, consulting and AI-first technology.",
  "description": "Global IT services and consulting company founded in Pune in 1981 by N. R. Narayana Murthy and six co-founders.",
  "headquarters": {
   "city": "Bengaluru",
   "state": "Karnataka",
   "country": "India"
  },
  "locations": [
   "Bengaluru (HQ)",
   "Pune",
   "Hyderabad",
   "Chennai",
   "Mysuru"
  ],
  "sizeRange": "5001+",
  "services": [
   "IT consulting",
   "Application development",
   "Cloud and data",
   "Business process management"
  ],
  "technologies": [
   "Java",
   "Python",
   "AWS",
   "Azure",
   "SAP",
   "AI / ML"
  ],
  "workMode": "Hybrid",
  "leadership": [
   {
    "name": "Salil Parekh",
    "role": "CEO & Managing Director"
   },
   {
    "name": "N. R. Narayana Murthy",
    "role": "Co-founder"
   }
  ],
  "careersUrl": "https://www.infosys.com/careers.html",
  "website": "https://www.infosys.com",
  "socialLinks": {
   "linkedin": "https://www.linkedin.com/company/infosys",
   "twitter": "",
   "other": ""
  },
  "milestones": [
   {
    "year": 1981,
    "text": "Founded in Pune"
   },
   {
    "year": 1993,
    "text": "Listed on the Indian stock exchanges"
   }
  ],
  "hiring": true,
  "brandColor": "#007cc3"
 },
 {
  "slug": "tcs",
  "name": "Tata Consultancy Services (TCS)",
  "industry": "IT Services",
  "location": "Mumbai, India",
  "foundedYear": 1968,
  "ceoName": "K. Krithivasan",
  "tagline": "Technology services and consulting, part of the Tata Group.",
  "description": "Indian multinational IT services and consulting company, part of the Tata Group, headquartered in Mumbai.",
  "headquarters": {
   "city": "Mumbai",
   "state": "Maharashtra",
   "country": "India"
  },
  "locations": [
   "Mumbai (HQ)",
   "Chennai",
   "Pune",
   "Hyderabad",
   "Kolkata",
   "Bengaluru"
  ],
  "sizeRange": "5001+",
  "services": [
   "IT services",
   "Consulting",
   "Digital transformation",
   "Business solutions"
  ],
  "technologies": [
   "Java",
   "Python",
   "Cloud",
   "SAP",
   "AI / ML"
  ],
  "workMode": "Hybrid",
  "leadership": [
   {
    "name": "K. Krithivasan",
    "role": "CEO & Managing Director"
   }
  ],
  "careersUrl": "https://www.tcs.com/careers",
  "website": "https://www.tcs.com",
  "socialLinks": {
   "linkedin": "https://www.linkedin.com/company/tata-consultancy-services",
   "twitter": "",
   "other": ""
  },
  "milestones": [
   {
    "year": 1968,
    "text": "Founded as Tata Computer Centre"
   },
   {
    "year": 2004,
    "text": "Initial public offering"
   }
  ],
  "hiring": true,
  "brandColor": "#0b2e6f"
 },
 {
  "slug": "wipro",
  "name": "Wipro",
  "industry": "IT Services",
  "location": "Bengaluru, India",
  "foundedYear": 1945,
  "ceoName": "Srini Pallia",
  "tagline": "Technology services and consulting.",
  "description": "Indian multinational technology services and consulting company, headquartered in Bengaluru. Founded in 1945 as Western India Vegetable Products by M. H. Hasham Premji.",
  "headquarters": {
   "city": "Bengaluru",
   "state": "Karnataka",
   "country": "India"
  },
  "locations": [
   "Bengaluru (HQ)",
   "Hyderabad",
   "Pune",
   "Chennai",
   "Noida"
  ],
  "sizeRange": "5001+",
  "services": [
   "IT services",
   "Consulting",
   "Engineering services",
   "Cloud and cybersecurity"
  ],
  "technologies": [
   "Java",
   "Python",
   "Cloud",
   "Cybersecurity",
   "AI / ML"
  ],
  "workMode": "Hybrid",
  "leadership": [
   {
    "name": "Srini Pallia",
    "role": "CEO & Managing Director"
   },
   {
    "name": "Rishad Premji",
    "role": "Executive Chairman"
   }
  ],
  "careersUrl": "https://careers.wipro.com",
  "website": "https://www.wipro.com",
  "socialLinks": {
   "linkedin": "https://www.linkedin.com/company/wipro",
   "twitter": "",
   "other": ""
  },
  "milestones": [
   {
    "year": 1945,
    "text": "Founded as Western India Vegetable Products"
   },
   {
    "year": 1980,
    "text": "Entered the IT business"
   }
  ],
  "hiring": true,
  "brandColor": "#341c53"
 },
 {
  "slug": "capgemini",
  "name": "Capgemini",
  "industry": "IT Services",
  "location": "Paris, France",
  "foundedYear": 1967,
  "ceoName": "Aiman Ezzat",
  "tagline": "Technology, engineering and business transformation.",
  "description": "French multinational IT services and consulting company founded in 1967 by Serge Kampf, with a large delivery presence in India.",
  "headquarters": {
   "city": "Paris",
   "state": "",
   "country": "France"
  },
  "locations": [
   "Paris (HQ)",
   "Mumbai",
   "Bengaluru",
   "Pune",
   "Chennai"
  ],
  "sizeRange": "5001+",
  "services": [
   "Consulting",
   "Technology and engineering services",
   "Cloud",
   "Data and AI"
  ],
  "technologies": [
   "Java",
   "Cloud",
   "SAP",
   "Data / AI",
   "Cybersecurity"
  ],
  "workMode": "Hybrid",
  "leadership": [
   {
    "name": "Aiman Ezzat",
    "role": "Chief Executive Officer"
   },
   {
    "name": "Serge Kampf",
    "role": "Founder"
   }
  ],
  "careersUrl": "https://www.capgemini.com/careers/",
  "website": "https://www.capgemini.com",
  "socialLinks": {
   "linkedin": "https://www.linkedin.com/company/capgemini",
   "twitter": "",
   "other": ""
  },
  "milestones": [
   {
    "year": 1967,
    "text": "Founded in Grenoble, France"
   }
  ],
  "hiring": true,
  "brandColor": "#0070ad"
 },
 {
  "slug": "accenture",
  "name": "Accenture",
  "industry": "IT Services",
  "location": "Dublin, Ireland",
  "foundedYear": 1989,
  "ceoName": "Julie Sweet",
  "tagline": "Professional services: strategy, consulting, technology and operations.",
  "description": "Global professional services company headquartered in Dublin, Ireland; it began in 1989 as the consulting arm of Arthur Andersen and took the Accenture name in 2001.",
  "headquarters": {
   "city": "Dublin",
   "state": "",
   "country": "Ireland"
  },
  "locations": [
   "Dublin (HQ)",
   "Bengaluru",
   "Mumbai",
   "Hyderabad",
   "Pune",
   "Gurugram"
  ],
  "sizeRange": "5001+",
  "services": [
   "Strategy and consulting",
   "Technology services",
   "Operations",
   "Industry X"
  ],
  "technologies": [
   "Cloud",
   "AI / ML",
   "SAP",
   "Salesforce",
   "Cybersecurity"
  ],
  "workMode": "Hybrid",
  "leadership": [
   {
    "name": "Julie Sweet",
    "role": "Chair & CEO"
   }
  ],
  "careersUrl": "https://www.accenture.com/in-en/careers",
  "website": "https://www.accenture.com",
  "socialLinks": {
   "linkedin": "https://www.linkedin.com/company/accenture",
   "twitter": "",
   "other": ""
  },
  "milestones": [
   {
    "year": 1989,
    "text": "Began as the consulting arm of Arthur Andersen"
   },
   {
    "year": 2001,
    "text": "Renamed Accenture"
   }
  ],
  "hiring": true,
  "brandColor": "#a100ff"
 }
];

const TICKETS = [
  ['Laptop battery drains very fast', 'IT Support', 'Medium', 'Battery lasts under an hour even when idle. Please check or replace.', 'In Progress'],
  ['Need access to the staging server', 'Access Request', 'High', 'Required for the sprint demo preparation.', 'Open'],
  ['Salary slip for November not visible', 'Payroll', 'Medium', 'The November payslip is missing from my documents.', 'Resolved'],
  ['Request for a second monitor', 'Facilities', 'Low', 'A second monitor would help with design reviews.', 'Open'],
  ['Wi-Fi keeps disconnecting on 2nd floor', 'IT Support', 'Urgent', 'Drops every few minutes during client calls.', 'In Progress'],
  ['Update emergency contact details', 'HR', 'Low', 'Need to change my emergency contact in the HR record.', 'Closed'],
];
const REVIEW_TEXTS = [
  [5, 'Great engineering culture', 'Worked on a joint project with this team. Clear communication, fast reviews and very professional delivery.'],
  [4, 'Reliable partner', 'Deadlines were met and the team was responsive. Documentation could be a little better.'],
  [5, 'Creative and organised', 'Smooth collaboration with good ideas and honest feedback throughout the engagement.'],
  [4, 'Good place to learn', 'Friendly people and a strong focus on learning. Processes are well defined.'],
];
const ONBOARDING = ['Submit ID and joining documents', 'Receive laptop and company accounts', 'HR induction and policy walkthrough', 'Meet the team and reporting manager', 'Complete security and code-of-conduct training', 'Agree first-30-days goals'];
module.exports = { TICKETS, REVIEW_TEXTS, ONBOARDING, REFERENCE_COMPANIES, PROJECT_META, FIRST, LAST, COLORS, SKILLS, COMPANIES, TASK_BY_DESIGNATION, EXPENSES, ANNOUNCEMENTS, DOCS };
