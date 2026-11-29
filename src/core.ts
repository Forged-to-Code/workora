export const categories=['Electrician','Plumber','Construction worker','Carpenter','Driver','Delivery worker','Painter','Mechanic','Domestic worker','Security guard','General labourer','AC technician'];
export const areas:Record<string,[number,number]>={'Vajarahalli':[12.8847,77.5488],'Electronic City':[12.845,77.660],'JP Nagar':[12.906,77.585],'Banashankari':[12.925,77.546],'Whitefield':[12.969,77.750],'Jayanagar':[12.930,77.583],'Bengaluru':[12.9716,77.5946]};
export type Job={id:string;employer_id:string;employer_name:string;title:string;description:string;required_skills:string[];wage_min:number;wage_max:number;wage_period:string;employment_type:string;city:string;locality:string;lat:number;lng:number;vacancies:number;working_hours:string;status:string;created_at:string;expires_at?:string;verified:boolean;availability?:string};
export type Filters={intent:string;skill:string;location:string;radius_km:number;minimum_wage:number;wage_period:string;employment_type:string;availability:string;language?:string;missing_fields?:string[];clarification_question?:string|null;job_index?:number|null;vacancies?:number|null;job_title?:string|null;description?:string|null;working_hours?:string|null;lat?:number;lng?:number};
export const emptyFilters:Filters={intent:'search_jobs',skill:'',location:'',radius_km:5,minimum_wage:0,wage_period:'',employment_type:'',availability:''};
export const examples=['Find electrician jobs within 5 km of Vajarahalli paying ₹800 per day.','Mujhe Bangalore mein 5 kilometre ke andar electrician ka kaam chahiye, jisme roz ke 800 rupaye milen.','Find part-time delivery jobs near Electronic City.'];
export const sampleJobs:Job[]=Array.from({length:36},(_,i)=>{const skill=categories[i%12];const locality=i%12===0?['Vajarahalli','Vajarahalli','Banashankari'][Math.floor(i/12)]:Object.keys(areas)[i%6];const [lat,lng]=areas[locality];const wage=skill==='Electrician'?850+i*3:500+(i*73)%700;return {id:`demo-job-${i+1}`,employer_id:i%3===0?'demo-employer':`demo-employer-${i%5}`,employer_name:['Greenline Services','MetroFix Works','Southside Projects','Urban Hands','Namma Trade Co.'][i%5]+' (fictional)',title:skill+(i%4===0?' • Immediate opening':' wanted'),description:`Looking for a dependable ${skill.toLowerCase()} for local assignments. Discuss duties, pay and safety with the employer before accepting.`,required_skills:[skill.toLowerCase()],wage_min:wage,wage_max:wage+150,wage_period:'day',employment_type:i%4===1?'part-time':'full-time',city:'Bengaluru',locality,lat:lat+(i%4)*.003,lng:lng+(i%3)*.003,vacancies:1+i%4,working_hours:'8 hours',status:'published',created_at:new Date(Date.now()-i*8640000).toISOString(),verified:i%3!==1,availability:'immediate'};});
export function parseIntent(text:string, prior:Filters=emptyFilters):Filters{
  const t=text.toLowerCase().replace(/[०-९]/g,digit=>String(digit.charCodeAt(0)-0x0966));
  const skill=categories.find(c=>t.includes(c.toLowerCase()))||(/बिजली|इलेक्ट्रीशियन/.test(t)?'Electrician':/प्लंबर/.test(t)?'Plumber':'');const loc=Object.keys(areas).find(a=>t.includes(a.toLowerCase()))||(/bangalore|बैंगलोर|बेंगलुरु/.test(t)?'Bengaluru':'');const radius=t.match(/(\d+)\s*(?:km|kilomet|किलो)/);const wage=t.match(/(?:₹|rs\.?\s*|inr\s*)(\d+)/)||t.match(/(\d+)\s*(?:rupees|rupaye|रुपये|रुपए|(?:per|a) day|\/day)/);const index=t.match(/(?:job|number)\s*(\d+)/);const intent=/\bapply\b|आवेदन/.test(t)?'apply_for_job':/\bsave\b/.test(t)?'save_job':/post a job|post job|hire|chahiye.*electricians|electricians chahiye/.test(t)?'post_job':/application status/.test(t)?'check_application_status':'search_jobs';return {...prior,intent,skill:skill?skill.toLowerCase():prior.skill,location:loc||prior.location,radius_km:radius?Math.max(1,Math.min(50,+radius[1])):prior.radius_km,minimum_wage:wage?+wage[1]:prior.minimum_wage,wage_period:/daily|(?:per|a) day|roz|रोज|(?:प्रति|हर)\s*दिन|\/day/.test(t)?'day':/month|monthly/.test(t)?'month':prior.wage_period,employment_type:/part.time/.test(t)?'part-time':/full.time/.test(t)?'full-time':prior.employment_type,availability:/immediate|today/.test(t)?'immediate':prior.availability,job_index:index?+index[1]:/second/.test(t)?2:/first/.test(t)?1:null,vacancies:/\b(two|do)\b/.test(t)?2:1,language:/mujhe|chahiye|[\u0900-\u097f]/.test(t)?'hi':'en'};}
export function distance(a:number,b:number,c:number,d:number){const r=Math.PI/180;const h=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));}
export function matchJobs(jobs: Job[], f: Filters, sort = 'best') {
  const origin = f.lat != null && f.lng != null ? [f.lat, f.lng] : areas[f.location];
  const skill = f.skill?.trim().toLowerCase() ?? '';
  const skillWords = skill.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const now = Date.now();

  return jobs.filter(job => {
    if (job.status !== 'published' || (job.expires_at && !(Date.parse(job.expires_at) > now))) return false;
    if (!skill || job.required_skills.some(required => required.toLowerCase().includes(skill))) return true;

    const titleWords: string[] = job.title.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
    return skillWords.length > 0 && skillWords.every(word => titleWords.includes(word));
  }).map(job => {
    const km = origin ? distance(origin[0], origin[1], job.lat, job.lng) : null;
    let score = 0;
    let total = 0;
    const add = (weight: number, value: number) => {
      total += weight;
      score += weight * value;
    };
    if (skill) add(40, 1);
    if (km !== null) add(25, Math.max(0, 1 - km / f.radius_km));
    if (f.minimum_wage) add(20, Math.min(1, job.wage_min / f.minimum_wage));
    if (f.availability) add(10, job.availability === f.availability ? 1 : 0);
    add(5, Math.max(0, 1 - (now - Date.parse(job.created_at)) / 86400000 / 30));
    return { ...job, km, score: Math.round(score / total * 100) };
  }).filter(job =>
    (!f.minimum_wage || job.wage_min >= f.minimum_wage) &&
    (!f.wage_period || job.wage_period === f.wage_period) &&
    (!f.employment_type || job.employment_type === f.employment_type) &&
    (!f.availability || job.availability === f.availability) &&
    (!f.location || origin || job.locality.toLowerCase() === f.location.toLowerCase() || job.city.toLowerCase() === f.location.toLowerCase()) &&
    (job.km === null || job.km <= f.radius_km),
  ).sort((a, b) => {
    switch (sort) {
      case 'nearest': return (a.km ?? Infinity) - (b.km ?? Infinity);
      case 'wage': return a.wage_period === b.wage_period ? b.wage_min - a.wage_min : a.wage_period.localeCompare(b.wage_period);
      case 'recent': return Date.parse(b.created_at) - Date.parse(a.created_at);
      case 'verified': return Number(b.verified) - Number(a.verified) || b.score - a.score;
      default: return b.score - a.score;
    }
  });
}
export const uid=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now();
