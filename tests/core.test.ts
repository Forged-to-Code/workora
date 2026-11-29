import {describe,it,expect} from 'vitest';
import {parseIntent,matchJobs,sampleJobs,distance,emptyFilters} from '../src/core';

it('reads Devanagari numbers in a Hindi voice transcript', () => {
  const filters = parseIntent('बेंगलुरु में ७ किलोमीटर के भीतर इलेक्ट्रीशियन का काम चाहिए, प्रति दिन ८०० रुपए।');
  expect(filters).toMatchObject({ skill: 'electrician', location: 'Bengaluru', radius_km: 7, minimum_wage: 800, wage_period: 'day' });
});

it('finds construction jobs by title when required skills list qualifications', () => {
  const filters = parseIntent('construction worker ka kam');
  const listing = { ...sampleJobs[0], required_skills: ['12th pass'] };
  const jobs = [
    { ...listing, title: 'Construction worker', id: 'construction' },
    { ...listing, title: 'Construction site worker', id: 'construction-site' },
    { ...listing, title: 'Warehouse worker', id: 'warehouse' },
    { ...listing, title: 'Construction worker', status: 'closed', id: 'closed' },
  ];

  expect(matchJobs(jobs, filters).map(job => job.id)).toEqual(['construction', 'construction-site']);
});

describe('matching',()=>{it('extracts a Hinglish search',()=>{const f=parseIntent('Mujhe Bangalore mein 5 kilometre ke andar electrician ka kaam chahiye, jisme roz ke 800 rupaye milen.');expect(f.skill).toBe('electrician');expect(f.radius_km).toBe(5);expect(f.minimum_wage).toBe(800);expect(f.wage_period).toBe('day')});it('applies hard constraints',()=>{const f=parseIntent('Find electrician jobs within 5 km of Vajarahalli paying ₹800 per day.');const rows=matchJobs(sampleJobs,f);expect(rows.length).toBeGreaterThan(0);for(const r of rows){expect(r.required_skills).toContain('electrician');expect(r.km).toBeLessThanOrEqual(5);expect(r.wage_min).toBeGreaterThanOrEqual(800)}});it('excludes closed jobs',()=>{expect(matchJobs([{...sampleJobs[0],status:'closed'}],emptyFilters)).toHaveLength(0)});it('calculates zero distance',()=>expect(distance(12,77,12,77)).toBe(0));it('recognizes second result',()=>expect(parseIntent('Apply for the second job').job_index).toBe(2));});
