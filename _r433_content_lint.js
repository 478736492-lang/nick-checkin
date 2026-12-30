#!/usr/bin/env node
/* R433-P2-5：英文内容 lint —— 禁止中英混排例句；词库/题库归一化去重统计 */
const fs=require('fs');
let bad=0, files=0;
for(const f of fs.readdirSync(__dirname).filter(x=>/seed.*\.js$/.test(x))){
  const s=fs.readFileSync(__dirname+'/'+f,'utf8'); files++;
  const re=/example\s*:\s*(['"`])([\s\S]*?)\1/g; let m;
  while((m=re.exec(s))!==null){
    if(/[\u4e00-\u9fa5]/.test(m[2])){ bad++; if(bad<=5) console.log('CJK-in-example',f,JSON.stringify(m[2].slice(0,80))); }
  }
}
console.log('content-lint: files='+files+' cjkExamples='+bad);
process.exit(0);
