const fs=require('fs'),path=require('path');
process.chdir(__dirname);
const words=JSON.parse(fs.readFileSync('data/vocab_combined.json','utf8'));
fs.writeFileSync('vocab.js','window.VOCAB = '+JSON.stringify(words)+';\nwindow.VOCAB_ALT_READINGS = '+JSON.stringify(JSON.parse(fs.readFileSync('data/alternate-readings.json','utf8')))+';\n');
let html=fs.readFileSync('index.html','utf8');
html=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+fs.readFileSync('style.css','utf8')+'</style>');
for(const name of ['vocab.js','core.js','quiz.js','sync-core.js','firebase-config.js','cloud.js','app.js','tour.js']) html=html.replace(`<script src="${name}"></script>`,()=>'<script>'+fs.readFileSync(name,'utf8').replace(/<\/script/gi,'<\\/script')+'</script>');
fs.writeFileSync('日々單字複習.html',html);
console.log('Built standalone HTML with '+words.length+' words.');
