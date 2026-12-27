const esc=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
function renderTalk(talk) { if (!talk) return '<section class="talk-panel"><h2>沟通口径待补充</h2></section>'; return `<section class="talk-panel"><header><div><p class="section-label">售前认知与话术训练</p><h2>先理解客户，再组织回应</h2><p class="opening">${esc(talk.opening)}</p></div></header><div class="talk-grid"><div><h3>先补齐哪些信息</h3><ol>${talk.key_questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></div><div><h3>这个角色为什么会关注</h3><ul>${talk.value_message.map((v) => `<li>${esc(v)}</li>`).join('')}</ul></div><div><h3>客户可能怎么质疑</h3>${talk.objections.map((o) => `<details><summary>${esc(o.objection)}</summary><p>${esc(o.response)}</p><small>使用边界：${esc(o.boundary)}</small></details>`).join('')}</div></div><p class="talk-next"><strong>继续预研：</strong>${esc(talk.next_action)}</p></section>`; }
function renderValidation(scene) { const v = scene.minimal_validation; return `<section class="validation-panel"><p class="section-label">POC 参考</p><h2>${esc(v.object)}</h2><div class="validation-grid"><div><h3>POC 前准备</h3><ul>${v.inputs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>先验证什么</h3><p>${esc(v.action)}</p><ul>${v.success.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>需要项目确认</h3><ul>${v.confirm.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>Demo 不代表什么</h3><ul>${v.no.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div><p class="common-next"><strong>建议下一步：</strong>${esc(scene.common_next_step)}</p></section>`; }
const groups=['教学型','研究型'], roles=['授课教师','技术负责人'], topics=['作业反馈','资料检索','实验预约','待审场景'];
const rows=[['批注草稿','教师复核','跨班汇总'],['片段匹配','出处核验','跨库索引'],['时段选择','冲突检测','候补递补']];
const selected=[], result=document.querySelector('#recommendation-result');
const map=a=>new Map(a.map(x=>[x.id,x]));
const items=a=>a.map((name,id)=>({id:id+1,name}));
function show(){
 result.innerHTML='';
 if(selected.filter(Boolean).length<3){result.textContent='请完成三步选择。';return}
 const [c,r,s]=selected, content={customers:items(groups),role_groups:items(roles),meta:{content_version:'demo'}};
 const recipe_ids={starter:1,standard:2,scale:3};
 const ids=s===1?[1]:[1,2];
 const talk=r===1?'先演示如何核对一份输出。':'先核对数据权限和接入条件。';
 const indexes={scenesById:map([{id:s,recipe_ids,status:s===4?'pending_review':'approved',customer_type_ids:ids}]),
 recipesById:map([1,2,3].map(id=>({id,main_product_id:id,status:'approved',scene_id:s,customer_type_ids:ids}))),
 productsById:map(items(rows[s-1]||[]).map(x=>({...x,status:'approved'}))),
 talksBySceneAndRole:new Map([[s+':'+r,talk]])};
 const x=getSolutionResult({content,indexes,customerTypeId:c,roleGroupId:r,sceneId:s});
 if(!x.ok){result.textContent='示例 · 暂不推荐。'+(x.reasons?.join(' ')||x.error);return}
 const plans=Object.values(x.tiers).map(t=>t.main_product.name);
 const [use,include,why,goal,check,confirm,teacher,objection,reply]=[
 [['首次试用一门课','多人协同批改','跨班教学复盘'],['样例作答与批注草稿','评分量表、修改记录、发布确认','按班汇总高频错因与复习建议'],['先检查是否指出具体错误','保留教师修改权，避免草稿误发','只汇总共性问题，减少个体信息流转'],'核对反馈能否定位到原答案','准备一份正确、一份有误的模拟作答，逐句核对批注，确认草稿不会自动发布。','谁能发布评语？是否允许保存作答？','先看一份错题批注，您可以改完再发。','会代替老师评分吗？','只生成草稿，评分和发布由教师确认。'],
 [['一份讲义内查找','多份讲义互有差异','多门课程共享资料'],['段落检索与原文预览','版本日期、出处与冲突提示','跨库索引与课程访问控制'],['先确定命中位置','让读者看到差异，不合并冲突结论','按授权扩大搜索范围'],'确认每条回答都有出处','准备相互矛盾的两段讲义和一道无答案的问题，核对出处、冲突提示与拒答。','谁维护版本？不同班级能否互查？','先用课程问题找原段落，点开就能核对。','讲义改版后怎么办？','展示版本和出处，出现冲突时提示核实。'],
 [['单个实验室','多班同时预约','高峰期资源紧张'],['开放时段与预约确认','预约锁定、冲突提示及取消','候补顺序、超时释放与通知'],['先让可用时间可见','防止同一位置被重复占用','释放的名额可按序补给下一位'],'验证并发预约不会重复确认','用两个模拟账户同时申请同一时段，再取消成功的预约，检查名额和候补状态。','谁有权取消？候补需要多久确认？','先看本周可用时段，再试一次取消。','两个班抢到同个时段怎么办？','只确认一次，另一方收到冲突提示。']
 ][s-1];
 const opening=r===1?teacher:'先隔离测试环境，验证权限边界，再看业务结果。';
 const q=r===1?objection:'权限配置错误时会怎样？';
 const response=r===1?reply:'用无权限的模拟身份复测，若仍能读取或操作则暂停接入。';
 const talkCard=renderTalk({opening,key_questions:[confirm],value_message:[r===1?goal:'控制访问范围并验证失败路径'],objections:[{objection:q,response,boundary:'仅说明验证思路'}],next_action:check});
 const validation=renderValidation({minimal_validation:{object:goal,inputs:['虚构素材、测试身份与预期结果'],action:check,success:['实际结果符合预期，异常有提示'],confirm:[confirm],no:['不代表真实环境已验收']},common_next_step:'记录异常并与使用者确认处理方式。'});
 result.innerHTML=`<section class="result-head"><div><p class="section-label">示例方案</p><h1>${topics[s-1]} / ${roles[r-1]}</h1><p>${opening}</p></div><div class="result-meta"><span>${x.customer.name}</span></div></section>
 <section class="tiers-section"><h2>三档方案对照</h2><div class="tier-table-wrap"><table class="tier-table"><thead><tr><th>选型依据</th><th>起步</th><th>常规</th><th>扩展</th></tr></thead><tbody>${[plans,use,include,why].map((items,k)=>'<tr><th>'+['重点','适合情况','包含内容','选择理由'][k]+'</th>'+items.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div></section>
 ${talkCard}${validation}<section class="talk-panel ask-panel"><h2>带入选择追问</h2><p>离线示例模式不调用模型。选择常见问题查看预设答复。</p><div class="quick"></div><form><input aria-label="追问" placeholder="自由提问需配置服务" required><button class="button primary">发送</button></form><div id="answer"></div></section>`;
 for(const [label,value] of [['先试哪一档？',plans[0]+'：'+why[0]],['如何验证？',check],[q,response]]){
  const btn=document.createElement('button');btn.textContent=label;
  btn.onclick=()=>result.querySelector('#answer').textContent='示例回复 · '+value;
  result.querySelector('.quick').append(btn);
 }
 result.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  const a=result.querySelector('#answer'),question=e.target.querySelector('input').value;
  const context={type:x.customer.name,role:x.roleGroup.name,scene:topics[s-1],plans,talk};
  a.textContent='正在准备…';
  try{
   if(location.protocol==='file:')throw Error();
   const res=await fetch('/ask',{method:'POST',body:JSON.stringify({context,question}),headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error();
   const data=await res.json();if(!data.answer)throw Error();
   a.textContent=data.answer;
  }catch{a.textContent='示例模式不调用模型。可使用预设问题，或检查服务配置。'}
 };
}
[groups,roles,topics].forEach((list,i)=>{
 const box=document.getElementById(['customer-type-options','role-group-options','scene-options'][i]);
 list.forEach((n,j)=>{
  const b=document.createElement('button');b.className=i===2?'scene-card':'segmented-button';b.textContent=n;
  b.onclick=()=>{selected[i]=j+1;for(const el of box.children)el.classList.toggle('selected',el===b);show();if(i===2)result.scrollIntoView({behavior:'instant'})};
  box.appendChild(b);
 });
});
document.querySelector('#scene-hint').textContent='作业反馈仅适用于教学型，资料检索和实验预约两类都适用。';
