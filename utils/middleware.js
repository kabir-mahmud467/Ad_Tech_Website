module.exports.ensureAuth = function(req,res,next){ if(req.isAuthenticated()) return next(); req.flash('error','Please sign in'); res.redirect('/auth/signin'); }
module.exports.ensureRole = function(role){ return function(req,res,next){ if(req.user && req.user.role===role) return next(); req.flash('error','Unauthorized'); res.redirect('/'); }}
