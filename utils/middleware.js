module.exports.ensureAuth = function(req,res,next){ if(req.isAuthenticated()) return next(); req.flash('error','অনুগ্রহ করে সাইন ইন করুন'); res.redirect('/auth/signin'); }
module.exports.ensureRole = function(role){ return function(req,res,next){ if(req.user && req.user.role===role) return next(); req.flash('error','আপনার অনুমতি নেই'); res.redirect('/'); }}
