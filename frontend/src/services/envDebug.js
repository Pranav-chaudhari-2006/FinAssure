// Environment Variable Debug Helper
// Add this at the top of your apiServices.js to debug

console.log('=== ENVIRONMENT VARIABLES DEBUG ===');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('REACT_APP_TWELVEDATA_API_KEY present:', !!process.env.REACT_APP_TWELVEDATA_API_KEY);
console.log('REACT_APP_NEWS_API_KEY_1 present:', !!process.env.REACT_APP_NEWS_API_KEY_1);
console.log('REACT_APP_NEWS_API_KEY_2 present:', !!process.env.REACT_APP_NEWS_API_KEY_2);
console.log('REACT_APP_FMP_API_KEY present:', !!process.env.REACT_APP_FMP_API_KEY);
console.log('REACT_APP_GROQ_API_KEY present:', !!process.env.REACT_APP_GROQ_API_KEY);
console.log('REACT_APP_API_NINJAS_KEY present:', !!process.env.REACT_APP_API_NINJAS_KEY);
console.log('All env keys:', Object.keys(process.env).filter(k => k.startsWith('REACT_APP_')));
console.log('===================================');
