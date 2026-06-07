require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
const passport = require('passport');
const morgan = require('morgan');
const methodOverride = require('method-override');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const https = require('https');
const CSPReport = require('./models/CSPReport');

const app = express();

// connect mongo
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/adtech';
mongoose.connect(MONGODB_URI).then(()=>console.log('Mongo connected')).catch(err=>console.error(err));

// view engine
app.set('view engine','ejs');
app.set('views', path.join(__dirname,'views'));

app.use(express.static(path.join(__dirname,'public')));
app.use(express.urlencoded({extended:true}));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(morgan('dev'));
// Helmet with stricter CSP for production
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: [],
      reportUri: ['/report-csp']
    }
  },
  crossOriginEmbedderPolicy: false
}));

// HSTS tuning
app.use(helmet.hsts({
  maxAge: 31536000,
  includeSubDomains: true,
  preload: true
}));

// CSP report endpoint - save to DB and log file
app.post('/report-csp', express.json({type: ['application/csp-report','application/json']}), async (req,res)=>{
  try{
    const userAgent = req.get('User-Agent') || '';
    const ip = req.ip || req.headers['x-forwarded-for'] || '';
    const doc = new CSPReport({ body: req.body, userAgent, ip });
    await doc.save();
    const entry = { time: new Date().toISOString(), body: req.body, userAgent, ip };
    const line = JSON.stringify(entry) + "\n";
    fs.appendFileSync('csp-reports.log', line);
  }catch(e){ console.error('Failed to store CSP report',e); }
  res.status(204).end();
});

// Note: rate limiting applied per-route in route files for finer control

// session
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({mongoUrl: MONGODB_URI})
}));
app.use(flash());

// passport setup
require('./utils/passport')(passport);
app.use(passport.initialize());
app.use(passport.session());

// locals
app.use((req,res,next)=>{
  res.locals.currentUser = req.user;
  res.locals.user = req.user;
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.formatBDT = (amount = 0) => {
    const value = Number(amount) || 0;
    return new Intl.NumberFormat('bn-BD', {
      style: 'currency',
      currency: 'BDT',
      maximumFractionDigits: 0
    }).format(value);
  };
  res.locals.roleLabel = (role = '') => ({
    admin: 'অ্যাডমিন',
    teacher: 'ইন্সট্রাক্টর',
    student: 'শিক্ষার্থী'
  }[role] || role);
  res.locals.statusLabel = (approved) => approved ? 'সক্রিয়' : 'অপেক্ষমাণ';
  next();
});

// routes
app.use('/', require('./routes/index'));
app.use('/auth', require('./routes/auth'));
app.use('/courses', require('./routes/courses'));
app.use('/admin', require('./routes/admin'));
app.use('/teacher', require('./routes/teacher'));
app.use('/student', require('./routes/student'));

// serve a favicon to avoid 404s
app.get('/favicon.ico', (req, res) => {
  const p = path.join(__dirname, 'public', 'favicon.svg');
  if (fs.existsSync(p)) return res.sendFile(p);
  res.status(204).end();
});

const PORT = process.env.PORT || 3000;

const sslKey = process.env.SSL_KEY; // path to key file
const sslCert = process.env.SSL_CERT; // path to cert file

if(sslKey && sslCert && fs.existsSync(sslKey) && fs.existsSync(sslCert)){
  const creds = { key: fs.readFileSync(sslKey), cert: fs.readFileSync(sslCert) };
  https.createServer(creds, app).listen(PORT, ()=>console.log(`HTTPS Server running on port ${PORT}`));
} else {
  app.listen(PORT, ()=>console.log(`HTTP Server running on port ${PORT}`));
}
