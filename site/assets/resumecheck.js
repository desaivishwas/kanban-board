(function(root){
'use strict';
// Resume vs job description checker. Pure functions, no network, no storage. Works in the browser and in node (tests).
// [canonical name, family, aliases...]. A "family" lets a near-miss count as partial (e.g. JD wants PySpark, resume says Spark).
var LEX=[
 ['Python','lang','python'],['SQL','lang','sql','t-sql','pl/sql','postgresql','mysql'],['Java','lang','java'],['Scala','lang','scala'],['Go','lang','golang'],['TypeScript','lang','typescript'],['JavaScript','lang','javascript','node.js','nodejs'],['C++','lang','c++'],['Rust','lang','rust'],['Bash/Shell','lang','bash','shell scripting'],
 ['PyTorch','dl','pytorch'],['TensorFlow','dl','tensorflow','keras'],['scikit-learn','ml','scikit-learn','sklearn'],['XGBoost','ml','xgboost','lightgbm'],['Pandas','pydata','pandas'],['NumPy','pydata','numpy'],
 ['LLMs','llm','llm','llms','large language model','large language models'],['Generative AI','llm','generative ai','genai','gen ai'],['RAG','llm','rag','retrieval augmented generation','retrieval-augmented generation'],
 ['Prompt engineering','llm','prompt engineering','prompt design','prompting'],['Fine-tuning','llm','fine-tuning','fine tuning','finetuning','lora','peft','rlhf'],['Function calling / tool use','llm','function calling','tool use','tool calling','tool interfaces'],['MCP / tool servers','llm','mcp','model context protocol','mcp server','mcp servers'],['Human-in-the-loop / guardrails','llm','human-in-the-loop','human in the loop','guardrails','approval checkpoints'],
 ['AI agents','llm','agentic','ai agents','agent framework','multi-agent','langgraph','autogen','crewai'],['LangChain','llm','langchain','llamaindex','llama index'],['Vector databases','vec','vector database','vector databases','vector db','embeddings','pinecone','weaviate','faiss','chroma','pgvector','milvus','qdrant'],
 ['OpenAI / Anthropic APIs','llm','openai','anthropic','claude','gpt','gemini','bedrock','vertex ai'],['Hugging Face','dl','hugging face','huggingface','transformers'],['NLP','ml','nlp','natural language processing'],['Computer vision','ml','computer vision'],
 ['Evaluation / evals','llm','evals','llm evaluation','model evaluation','evaluation framework'],['Machine learning','ml','machine learning','ml models','ml engineering'],['Deep learning','dl','deep learning','neural network','neural networks'],['Forecasting / time series','ml','forecasting','time series','time-series'],
 ['MLOps','mlops','mlops','ml ops','model deployment','model serving','mlflow','kubeflow','sagemaker','feature store'],
 ['Spark','spark','spark','pyspark','apache spark','spark sql'],['Kafka','stream','kafka','kinesis','pub/sub','pubsub','event streaming'],['Flink / streaming','stream','flink','spark streaming','streaming pipelines','stream processing'],['Airflow','orch','airflow','dagster','prefect','luigi','orchestration'],
 ['dbt','dbt','dbt'],['ETL / ELT','pipe','etl','elt','data pipeline','data pipelines','data ingestion','data integration'],['Data warehouse','dwh','data warehouse','data warehousing','snowflake','bigquery','redshift','synapse'],['Databricks / Lakehouse','dwh','databricks','lakehouse','delta lake','iceberg','hudi'],
 ['Data modelling','model','data modelling','data modeling','dimensional modeling','star schema'],['Data quality','dq','data quality','data validation','great expectations','data observability','data governance'],['Data lake','dwh','data lake','s3','adls','gcs'],
 ['Hadoop / Hive','spark','hadoop','hive','hdfs'],['NoSQL','db','nosql','mongodb','cassandra','dynamodb','redis','elasticsearch'],['PostgreSQL','db','postgres','postgresql'],
 ['AWS','cloud','aws','amazon web services','ec2','lambda','glue','emr'],['Azure','cloud','azure','azure data factory','adf'],['GCP','cloud','gcp','google cloud'],
 ['Docker','devops','docker','containers','containerization'],['Kubernetes','devops','kubernetes','k8s','eks','gke'],['CI/CD','devops','ci/cd','cicd','github actions','jenkins','gitlab ci','continuous integration'],['Terraform / IaC','devops','terraform','infrastructure as code','iac','cloudformation'],
 ['Git','devops','git','github','gitlab'],['Linux','devops','linux','unix'],['REST APIs','api','rest','restful','rest api','rest apis','api design','fastapi','flask','django','grpc','graphql'],['Microservices','api','microservices','distributed systems','system design'],
 ['Observability / monitoring','ops','monitoring','observability','prometheus','grafana','datadog','logging'],['Testing','eng','unit testing','pytest','test automation','tdd','integration tests'],['Data structures & algorithms','eng','data structures','algorithms'],
 ['Scalability / performance','eng','scalability','scalable','performance optimization','low latency','high throughput'],['Enterprise integration (SAP / ERP)','integ','sap','s/4hana','odata','erp','mulesoft','esb','system of record','systems of record','enterprise integration','integration layer'],['Auth (OAuth / RBAC)','sec','oauth','rbac','least-privilege','least privilege','sso','secrets management','service principals'],['Audit logging','sec','audit logging','audit trails','audit trail'],['Security / privacy','eng','security','privacy','gdpr','compliance','pii'],
 ['Dashboards / BI','bi','tableau','power bi','looker','superset','metabase','dashboards','data visualization','visualisation','visualization'],['Streamlit / demos','bi','streamlit','gradio'],['A/B testing / experimentation','stats','a/b testing','experimentation','hypothesis testing'],['Statistics','stats','statistics','statistical'],
 ['Agile / Scrum','proc','agile','scrum','sprint'],['Documentation','proc','documentation','technical writing'],['Mentoring','soft','mentoring','mentor','coaching'],['Stakeholder communication','soft','stakeholder','stakeholders','cross-functional','customer-facing','client-facing'],
 ['End-to-end ownership','soft','end-to-end','end to end'],['Customer deployments','soft','forward deployed','solution architect','solutions engineer','implementation','onboarding customers']
];
var STOP='the a an and or of to in for on with by at from as is are be this that these those you your we our us will can may must should have has had not but if than then so such it its their they them who which what when where how all any each per via also more most other into over under about across within without between including include includes using use used work working works role team teams company join looking ability strong good great new well plus years year experience skills skill required preferred responsibilities requirements qualifications etc one two three build building develop developing design designing support help make like get able knowledge understanding understand excellent great candidate position opportunity business data engineer engineering software'.split(' ');
function esc(s){return s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&')}
var RX={};LEX.forEach(function(e){RX[e[0]]=e.slice(2).map(function(a){return new RegExp('(^|[^a-z0-9+#])'+esc(a)+'(?=$|[^a-z0-9+#])','g')})});
function norm(t){return (' '+String(t||'').toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/[\u2013\u2014]/g,'-').replace(/\u00a0/g,' ')+' ')}
function count(text,name){var n=0;RX[name].forEach(function(r){r.lastIndex=0;var m=text.match(r);if(m)n+=m.length});return n}
// Split the JD into sections so "nice to have" terms weigh less than "requirements".
function sections(jd){
  var state='req',out=[];
  String(jd||'').split(/\r?\n/).forEach(function(line){
    var l=line.trim();if(!l)return;
    var head=l.length<=70&&(/:\s*$/.test(l)||(!/[.;]$/.test(l)&&l.split(/\s+/).length<=7));
    if(head){
      if(/(preferred|nice to have|nice-to-have|bonus|good to have|desirable|a plus|extra credit|even better)/i.test(l)){state='nice';return}
      if(/(requirement|qualification|what you.?ll need|you have|must have|who you are|minimum|skills|about you|what we.?re looking)/i.test(l)){state='req';return}
      if(/(responsibilit|what you.?ll do|the role|day to day|you will|in this role)/i.test(l)){state='resp';return}
      if(/(benefit|perks|about us|about the company|why join|compensation|equal opportunity)/i.test(l)){state='skip';return}
    }
    if(state!=='skip')out.push([state,l]);
  });
  return out;
}
function experience(jd,resume){
  var ask=null,m,rx=/(\d{1,2})\s*(?:\+|-|to|\u2013)?\s*(\d{1,2})?\s*\+?\s*(?:years?|yrs?)\b/gi,t=String(jd||'');
  while((m=rx.exec(t))){var ctx=t.slice(Math.max(0,m.index-60),m.index+90).toLowerCase();if(/experience|exp\b|work|industry|professional|hands-on/.test(ctx)){var v=+m[1];if(ask===null)ask=v}}
  var have=null;rx=/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/gi;t=String(resume||'');
  while((m=rx.exec(t))){var c2=t.slice(Math.max(0,m.index-40),m.index+60).toLowerCase();if(/experience|exp\b|professional|engineer|analyst/.test(c2)){have=have===null?+m[1]:Math.max(have,+m[1])}}
  return {ask:ask,have:have};
}
function words(t){return (String(t||'').toLowerCase().match(/[a-z][a-z+#-]{2,}/g)||[])}
function hygiene(resume){
  var t=String(resume||''),w=words(t),lines=t.split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean);
  var bullets=lines.filter(function(l){return /^[\u2022\u25cf\u25aa\u2013\-*]\s*\S/.test(l)||/^\d+[.)]\s/.test(l)});
  var body=bullets.length?bullets:lines.filter(function(l){return l.split(/\s+/).length>=8});
  var withNum=body.filter(function(l){return /\d/.test(l)}).length;
  var weak=body.filter(function(l){return /^[\u2022\u25cf\u25aa\u2013\-*\s]*(responsible for|worked on|helped|assisted|involved in|duties|tasked with|participated)/i.test(l)});
  var long=body.filter(function(l){return l.split(/\s+/).length>38});
  var low=t.toLowerCase();
  var secs={Experience:/\b(experience|employment|work history)\b/.test(low),Education:/\beducation\b/.test(low),Skills:/\bskills\b|technical skills|tech stack/.test(low),Projects:/\bprojects?\b/.test(low)};
  return {wordCount:w.length,bullets:body.length,withNumbers:withNum,weak:weak.slice(0,4),long:long.slice(0,3),sections:secs};
}
// Terms the posting asks for, with a weight each (requirement 3, role 2, nice-to-have 1, plus a little for repeats).
function jdTerms(jd){
  var J=norm(jd),secs=sections(jd),by={req:'',resp:'',nice:''};
  secs.forEach(function(s){by[s[0]]+=' '+s[1]});
  var NJ={req:norm(by.req),resp:norm(by.resp),nice:norm(by.nice)},out=[];
  LEX.forEach(function(e){
    var name=e[0],c=count(J,name);if(!c)return;
    var lvl='req';if(!count(NJ.req,name)){if(count(NJ.resp,name))lvl='resp';else if(count(NJ.nice,name))lvl='nice'}
    out.push({name:name,family:e[1],level:lvl,count:c,w:({req:3,resp:2,nice:1})[lvl]+Math.min(c-1,2)*.5});
  });
  return out;
}
function termsIn(text){var T=norm(text),o=[];LEX.forEach(function(e){if(count(T,e[0]))o.push(e[0])});return o}
function analyse(jd,resume){
  var R=norm(resume),terms=jdTerms(jd),items=[],totalW=0,gotW=0;
  terms.forEach(function(t){
    var inR=count(R,t.name)>0,partial=false,near='';
    if(!inR){LEX.forEach(function(o){if(!partial&&o[0]!==t.name&&o[1]===t.family&&count(R,o[0])>0){partial=true;near=o[0]}})}
    totalW+=t.w;gotW+=inR?t.w:(partial?t.w*.5:0);
    items.push({term:t.name,family:t.family,level:t.level,count:t.count,status:inR?'match':(partial?'partial':'missing'),near:near});
  });
  var score=totalW?Math.round(100*gotW/totalW):null;
  var rWords={};words(resume).forEach(function(x){rWords[x]=1});
  var freq={};words(jd).forEach(function(x){if(STOP.indexOf(x)<0&&!rWords[x])freq[x]=(freq[x]||0)+1});
  var known={};LEX.forEach(function(e){e.slice(2).forEach(function(a){a.split(/[\s\/-]+/).forEach(function(p){known[p]=1})})});
  var other=Object.keys(freq).filter(function(k){return freq[k]>=2&&!known[k]}).sort(function(a,b){return freq[b]-freq[a]}).slice(0,12).map(function(k){return {term:k,count:freq[k]}});
  return {score:score,items:items,experience:experience(jd,resume),other:other,hygiene:hygiene(resume),jdWords:words(jd).length};
}
function tips(r){
  var t=[],miss=r.items.filter(function(i){return i.status==='missing'}).sort(function(a,b){return (b.level==='req')-(a.level==='req')}),part=r.items.filter(function(i){return i.status==='partial'});
  miss.filter(function(i){return i.level!=='nice'}).slice(0,6).forEach(function(i){t.push('The posting asks for '+i.term+' ('+(i.level==='req'?'a requirement':'part of the role')+') and your resume never mentions it. If you have really used it, add it to a bullet that shows what you built with it; if not, leave it out and expect it as an interview gap.')});
  part.slice(0,3).forEach(function(i){t.push('The posting wants '+i.term+'; your resume has the related '+i.near+'. Only if you have genuinely used '+i.term+', name it once in a bullet. Otherwise treat it as a gap you can talk about honestly.')});
  var e=r.experience;if(e.ask!==null&&e.have!==null&&e.ask>e.have)t.push('The posting asks for '+e.ask+'+ years and your resume says '+e.have+'+. Check the rubric (experience gate) before applying; do not stretch the number.');
  else if(e.ask!==null&&e.have===null)t.push('The posting asks for '+e.ask+'+ years. State your years of experience near the top of the resume so it can be matched.');
  var h=r.hygiene;
  if(h.wordCount&&h.wordCount<350)t.push('The resume is short ('+h.wordCount+' words). One page usually holds 450 to 650.');
  if(h.wordCount>720)t.push('The resume is long ('+h.wordCount+' words) for one page. Cut the oldest or weakest bullets.');
  if(h.bullets&&h.withNumbers/h.bullets<.4)t.push('Only '+h.withNumbers+' of '+h.bullets+' bullets carry a number. Add a real metric (volume, time saved, accuracy, users) to the strongest ones. Use only figures you can defend.');
  if(h.weak.length)t.push('Replace weak openers ("responsible for", "worked on", "helped") with what you built or changed: e.g. "'+h.weak[0].replace(/^[^A-Za-z]*/,'').slice(0,60)+'..."');
  if(h.long.length)t.push('Some bullets run over 38 words. Split them: action, scale, result.');
  Object.keys(h.sections).forEach(function(k){if(!h.sections[k])t.push('No "'+k+'" section found. Add the heading so parsers can find it.')});
  if(!t.length)t.push('Nothing major missing. Re-read the posting once for tone and the exact job title, and mirror it in your headline.');
  return t;
}
function report(r){
  var L=['Resume vs job description','Keyword match: '+(r.score===null?'no known skills found in the posting':r.score+'%')];
  ['missing','partial','match'].forEach(function(s){var a=r.items.filter(function(i){return i.status===s});if(a.length)L.push((s==='match'?'Matched':s==='partial'?'Partial':'Missing')+': '+a.map(function(i){return i.term+(i.level==='nice'?' (nice to have)':'')}).join(', '))});
  L.push('','To improve:');tips(r).forEach(function(x,i){L.push((i+1)+'. '+x)});return L.join('\n');
}
var api={analyse:analyse,tips:tips,report:report,LEX:LEX,jdTerms:jdTerms,termsIn:termsIn};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ResumeCheck=api;
})(typeof window!=='undefined'?window:this);
