import React from 'react';
import { ArrowRight, ArrowUpRight, AudioLines, BadgeCheck, Bike, Bookmark, BriefcaseBusiness, Building2, CarFront, Fan, Hammer, HardHat, House, Languages, MapPin, Menu, Moon, PaintRoller, Search, Shield, Shovel, SlidersHorizontal, Sun, UserRound, Wrench, X, Zap } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import {MicIcon,hindiTrades} from './visuals';
import heroPhoto from './assets/workora-voice-hero.webp';
import {Api,Config} from './api';
import {createClient as createSupabaseClient} from './utils/supabase/client';
import {categories,areas,sampleJobs,examples,emptyFilters,parseIntent,matchJobs,uid,Job,Filters} from './core';
const store=(key:string,fallback:any)=>{try{return JSON.parse(localStorage.getItem('workora-'+key)||'null')??fallback}catch{return fallback}};
const save=(key:string,value:any)=>{try{localStorage.setItem('workora-'+key,JSON.stringify(value))}catch{}};
const nav=(path:string)=>{location.hash=path;window.scrollTo(0,0)};
type AccountRole = 'worker' | 'employer';
type Account = { id: string; role: AccountRole | 'admin'; full_name: string; verification_status: string };
type Theme = 'light' | 'dark';

const accountRoles = [
  { role: 'worker', title: 'Worker', description: 'Find and apply for local jobs.', icon: UserRound },
  { role: 'employer', title: 'Employer', description: 'Post jobs and hire workers.', icon: Building2 },
] as const;

function readLocation() {
  const [route, query] = location.hash.slice(1).split('?', 2);
  const role = new URLSearchParams(query).get('role');
  return { route: route || '/', authRole: role === 'worker' || role === 'employer' ? role : null };
}

const dashboardPath = (role: Account['role']) => role === 'admin' ? '/admin' : `/${role}/dashboard`;

const emptyAccountRecords = { profile: {}, applications: [], saved: [], notifications: [], reports: [], users: [] };

function setPageTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#121b15' : '#f6f6ed');
}

function authErrorMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  if (code === 'invalid_credentials') return 'The email or password is incorrect.';
  if (code === 'email_not_confirmed') return 'Confirm your email using the link in your inbox, then sign in.';
  if (code === 'user_already_exists') return 'An account already uses this email. Sign in instead.';
  return error instanceof Error ? error.message : 'We couldn’t complete your request. Please try again.';
}
const money=(n:number)=>'₹'+Number(n).toLocaleString('en-IN');
const verificationLabel = (status: string | null | undefined) =>
  status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Not verified';
const tradeIcons = [Zap, Wrench, HardHat, Hammer, CarFront, Bike, PaintRoller, Wrench, House, Shield, Shovel, Fan];

function TradeIcon({ skill }: { skill: string }) {
  const match = categories.findIndex(category => skill.toLowerCase().includes(category.toLowerCase()));
  const Icon = tradeIcons[match] ?? BriefcaseBusiness;
  return <Icon size={21} strokeWidth={1.65} aria-hidden="true"/>;
}

function Brand() {
  return <a className="brand" href="#/" aria-label="Workora home">
    <img src="/workora-mark.png" width="36" height="36" alt=""/>
    <span>workora</span>
  </a>;
}
const statuses=['submitted','under review','shortlisted','accepted','rejected','withdrawn','completed'];
const roleLinks:Record<string,[string,string][]>= {worker:[['dashboard','Overview'],['assistant','AI assistant'],['applications','My applications'],['saved','Saved jobs'],['map','Nearby map'],['profile','My profile'],['verification','Verification'],['notifications','Notifications'],['settings','Settings']],employer:[['dashboard','Overview'],['post-job','Post a job'],['jobs','Manage jobs'],['applicants','Applicants'],['profile','Business profile'],['verification','Verification']],admin:[['','Overview'],['users','Users'],['jobs','Job moderation'],['reports','Reports']]};
const pageTitles:Record<string,string>={'/about':'About Workora','/how-it-works':'How Workora works','/employers':'Hire locally. Build your team.','/faq':'Frequently asked questions','/contact':'Contact us','/privacy':'Privacy policy','/terms':'Terms and conditions'};
const faq=[['How does Workora find jobs?','Describe your trade, preferred area, pay and distance. Workora extracts filters and ranks matching database listings.'],['Do I need Wispr Flow?','No. Use the microphone in a supported browser, type your request, or use your Wispr Flow shortcut.'],['Are jobs guaranteed?','No. Match scores reflect preferences, not hiring guarantees. Always check the employer and terms.'],['How does verification work?','Workora checks accounts manually. Workers and employers can see their status under Verification.'],['Are demo jobs real?','No. Demo listings and employers are fictional; do not contact them.']];
interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => BrowserSpeechRecognition;
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
};

type VoiceCommandProps = {
  value: string;
  language: string;
  busy: boolean;
  featured?: boolean;
  onChange: (value: string) => void;
  onSearch: () => void;
};

type VoiceCommandState = {
  phase: 'idle' | 'starting' | 'listening' | 'finishing';
  preview: string;
  feedback: string;
  help: boolean;
  editorOpen: boolean;
};

const speechErrors: Record<string, string> = {
  'not-allowed': 'Microphone access was blocked. Allow it in your browser or type your request.',
  'service-not-allowed': 'This browser blocked speech recognition. You can type your request.',
  'audio-capture': 'No microphone could be used. Check your microphone or type your request.',
  'no-speech': 'No speech was detected. Try again or type your request.',
  network: 'Speech recognition could not connect. Try again or type your request.',
  'language-not-supported': 'Your browser cannot recognize this language. Switch languages or type your request.',
  aborted: 'Voice input canceled.',
};

class VoiceCommandInput extends React.Component<VoiceCommandProps, VoiceCommandState> {
  state: VoiceCommandState = { phase: 'idle', preview: '', feedback: '', help: false, editorOpen: false };
  private field = React.createRef<HTMLTextAreaElement>();
  private recognition: BrowserSpeechRecognition | null = null;

  componentWillUnmount() {
    this.cancelRecognition();
  }

  private cancelRecognition() {
    const recognition = this.recognition;
    this.recognition = null;
    recognition?.abort();
  }

  private finishRecognition(feedback: string) {
    this.recognition = null;
    this.setState({ phase: 'idle', preview: '', feedback });
  }

  private openEditor = () => {
    this.setState({ editorOpen: true }, () => this.field.current?.focus());
  };

  private toggleRecognition = () => {
    if (this.recognition) {
      if (this.state.phase === 'starting') {
        this.cancelRecognition();
        this.finishRecognition('Voice input canceled.');
      } else if (this.state.phase === 'listening') {
        this.setState({ phase: 'finishing', feedback: 'Finishing transcription…' });
        this.recognition.stop();
      }
      return;
    }

    const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow;
    const Recognition = SpeechRecognition ?? webkitSpeechRecognition;
    if (!Recognition) {
      this.setState({ help: true, feedback: 'This browser does not support voice input. You can type your request.' });
      this.openEditor();
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.lang = this.props.language === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;
      let finalTranscript = '';

      recognition.onstart = () => {
        if (this.recognition !== recognition) return;
        this.setState({ phase: 'listening', feedback: 'Listening… Say what kind of work you’re looking for.' });
      };
      recognition.onresult = ({ results }) => {
        if (this.recognition !== recognition) return;
        const segments = Array.from(results);
        finalTranscript = segments.filter(result => result.isFinal).map(result => result[0].transcript).join('').trim();
        const preview = segments.map(result => result[0].transcript).join('').trim();
        this.setState({ preview });
      };
      recognition.onerror = ({ error }) => {
        if (this.recognition !== recognition) return;
        this.finishRecognition(speechErrors[error] ?? 'Voice input failed. Try again or type your request.');
      };
      recognition.onend = () => {
        if (this.recognition !== recognition) return;
        if (finalTranscript) this.props.onChange(finalTranscript);
        this.finishRecognition(finalTranscript
          ? 'Transcript ready. Review it, then select Find matching jobs.'
          : 'No speech was recognized. Try again or type your request.');
      };

      this.recognition = recognition;
      this.setState({ phase: 'starting', feedback: 'Waiting for microphone access…' });
      recognition.start();
    } catch {
      this.finishRecognition('Could not start the microphone. Try again or type your request.');
    }
  };

  render() {
    const { value, language, busy, featured, onChange, onSearch } = this.props;
    const { phase, preview, feedback, help, editorOpen } = this.state;
    const active = phase !== 'idle';
    const showEditor = !featured || active || Boolean(value) || editorOpen;
    const micLabel = {
      idle: featured ? 'Speak to find a job' : 'Start voice input',
      starting: 'Cancel voice input',
      listening: 'Stop listening',
      finishing: 'Transcribing…',
    }[phase];

    return <div className={`command${featured ? ' command--featured' : ''}`}>
      <button type="button" className="voice-start" data-phase={phase} disabled={busy || phase === 'finishing'} onClick={this.toggleRecognition}>
        <span className="mic-disc" aria-hidden="true"><MicIcon/></span>
        <span><strong>{micLabel}</strong><small>{language === 'hi' ? 'हिन्दी (भारत)' : 'English (India)'}</small></span>
        <AudioLines className="voice-signal" size={23} strokeWidth={1.5} aria-hidden="true"/>
      </button>
      <div role="status">{feedback && <p className="hint">{feedback}</p>}</div>
      {showEditor ? <div className="command-editor">
        <textarea ref={this.field} aria-label="Job command" value={preview || value} readOnly={active}
          onChange={event => onChange(event.target.value)} placeholder="Tell us what kind of work you’re looking for…" rows={2}/>
        <div className="command-foot">
          <button type="button" className="link-btn" aria-expanded={help} onClick={()=>this.setState(state => ({ help: !state.help }))}>Dictation help</button>
          <button type="button" className="primary" disabled={busy || active || !value.trim()} onClick={onSearch}>
            {busy ? 'Interpreting…' : 'Find matching jobs'} <ArrowRight size={16} aria-hidden="true"/>
          </button>
        </div>
        {help && <p className="hint">Allow microphone access, then review the transcript before searching. You can also type or use your <a href="https://wisprflow.ai/" target="_blank" rel="noreferrer">Wispr Flow</a> shortcut in the text field.</p>}
        {!featured && <div className="chips">{examples.map((example, index) =>
          <button type="button" key={example} disabled={active} onClick={()=>onChange(example)}>{['Electrician · ₹800/day', 'हिंदी / Hinglish', 'Delivery · part-time'][index]}</button>
        )}</div>}
      </div> : <button type="button" className="type-instead" onClick={this.openEditor}>Type instead</button>}
    </div>;
  }
}
export class App extends React.Component<{config: Config; StreetMap?: React.ComponentType<{jobs: any[]}>}, any> {
 api: Api;
 supabase: ReturnType<typeof createSupabaseClient>;
 authSubscription?: { unsubscribe: () => void };
 private refreshVersion = 0;

 constructor(props: {config: Config; StreetMap?: React.ComponentType<{jobs: any[]}>}) {
   super(props);
   const { config } = props;
   const demoAccount = config.demo ? store('demo-session', null) : null;
   this.supabase = config.demo ? null : createSupabaseClient(config.url, config.key);
   this.api = new Api(config);
   this.state = {
     ...readLocation(),
     ...emptyAccountRecords,
     session: demoAccount,
     user: demoAccount,
     jobs: config.demo ? store('jobs', sampleJobs) : [],
     applications: config.demo ? store('applications', []) : [],
     saved: config.demo ? store('saved', []) : [],
     notifications: config.demo ? store('notifications', []) : [],
     reports: config.demo ? store('reports', []) : [],
     filters: { ...emptyFilters },
     command: '', busy: false, toast: '', sort: 'best', view: 'list',
     language: store('lang', 'en'), theme: store('theme', 'light') === 'dark' ? 'dark' : 'light',
     mobile: false, history: config.demo ? store('history', []) : [],
     draft: null, dialog: null, error: '', provider: 'Local parser', loading: false,
     authError: '', authNotice: '', authSubmitting: false,
     passwordReset: !config.demo && new URLSearchParams(location.search).get('flow') === 'recovery' ? 'checking' : null,
   };
 }

 componentDidMount() {
   setPageTheme(this.state.theme);
   window.addEventListener('hashchange', this.routeChanged);
   this.authSubscription = this.supabase?.auth.onAuthStateChange((event, session) => {
     if (event === 'SIGNED_OUT') {
       this.clearLiveSession();
     } else {
       this.api.token = session?.access_token || '';
       this.setState({ session });
       if (event === 'PASSWORD_RECOVERY' && session) this.setState({ passwordReset: 'ready' });
     }
   }).data.subscription;
   void this.refresh();
 }

 componentWillUnmount() {
   this.refreshVersion++;
   window.removeEventListener('hashchange', this.routeChanged);
   this.authSubscription?.unsubscribe();
 }

 routeChanged = () => this.setState({ ...readLocation(), mobile: false, authError: '', authNotice: '' });

 toggleTheme = () => {
   const theme: Theme = this.state.theme === 'dark' ? 'light' : 'dark';
   setPageTheme(theme);
   save('theme', theme);
   this.setState({ theme });
 };

 tr=(en:string,hi:string)=>this.state.language==='hi'?hi:en;
 notify=(toast:string)=>{this.setState({toast});setTimeout(()=>this.setState((s:any)=>s.toast===toast?{toast:''}:null),4200)};
 fail=(e:any)=>{this.notify(e.message||String(e));};
 update=(key:string,value:any)=>{this.setState({[key]:value});if(this.props.config.demo)save(key,value)};
 private async loadAccount(api: Api, userId: string): Promise<Account> {
   const [account] = await api.table('profiles', 'select=*&id=eq.' + encodeURIComponent(userId));
   if (!account) throw new Error('Your sign-in worked, but your Workora profile is missing. Please contact support.');
   if (account.role !== 'worker' && account.role !== 'employer' && account.role !== 'admin') {
     throw new Error('Your Workora account has an unrecognized role. Please contact support.');
   }
   return account;
 }

 private setAccount(session: Session | null, user: Account | null) {
   this.setState((state: any) => ({
     ...(state.user?.id !== user?.id ? { ...emptyAccountRecords, jobs: [], dialog: null, draft: null } : {}),
     session,
     user,
   }));
 }

 private clearLiveSession() {
   this.refreshVersion++;
   this.api.token = '';
   this.setState({ ...emptyAccountRecords, session: null, user: null, jobs: [], dialog: null, draft: null, loading: false, passwordReset: null });
 }

 private async loadAccountRecords(api: Api, user: Account) {
   const roleTable = user.role === 'worker' ? 'worker_profiles' : user.role === 'employer' ? 'employer_profiles' : null;
   const [ownedJobs, [profile], applications, saved, notifications, reports, users] = await Promise.all([
     user.role === 'employer' || user.role === 'admin' ? api.table('jobs', 'select=*&limit=1000') : [],
     roleTable ? api.table(roleTable, 'user_id=eq.' + encodeURIComponent(user.id)) : [],
     api.table('applications'),
     api.table('saved_jobs'),
     api.table('notifications'),
     api.table('reports'),
     user.role === 'admin' ? api.table('profiles') : [],
   ]);
   return { ownedJobs, profile: profile || {}, applications, saved, notifications, reports, users };
 }

 async refresh(signedIn?: { session: Session; user: Account }) {
   if (this.props.config.demo) return;
   const version = ++this.refreshVersion;
   this.setState({ loading: true, error: '' });

   try {
     if (!this.supabase) throw new Error('Configure Supabase before using live mode.');
     let session = signedIn?.session ?? null;
     if (!signedIn) {
       const { data, error } = await this.supabase.auth.getSession();
       if (error) throw error;
       session = data.session;
     }
     if (version !== this.refreshVersion) return;

     const api = new Api(this.props.config, session?.access_token || '');
     this.api.token = api.token;
     if (this.state.user && this.state.user.id !== session?.user.id) this.setAccount(session, null);
     const user = signedIn?.user ?? (session ? await this.loadAccount(api, session.user.id) : null);
     if (version !== this.refreshVersion) return;
     this.setAccount(session, user);

     const [listings, records] = await Promise.allSettled([
       api.table('public_jobs', 'select=*&limit=1000'),
       user ? this.loadAccountRecords(api, user) : null,
     ]);
     if (version !== this.refreshVersion) return;
     const { ownedJobs, ...accountRecords } = records.status === 'fulfilled' && records.value
       ? records.value
       : { ...emptyAccountRecords, ownedJobs: [] };
     const jobs: Job[] = listings.status === 'fulfilled' ? listings.value : [];
     const jobIds = new Set(jobs.map(job => job.id));
     const failure = listings.status === 'rejected' ? listings.reason : records.status === 'rejected' ? records.reason : null;
     this.setState({
       ...accountRecords,
       jobs: [...jobs, ...ownedJobs.filter((job: Job) => !jobIds.has(job.id))],
       error: failure ? authErrorMessage(failure) : '',
     });
   } catch (error) {
     if (version === this.refreshVersion) this.setState({ error: authErrorMessage(error) });
   } finally {
     if (version === this.refreshVersion) this.setState({ loading: false });
   }
 }

 async login(event: React.FormEvent<HTMLFormElement>, register = false) {
   event.preventDefault();
   const role: AccountRole | null = this.state.authRole;
   if (!role || this.state.authSubmitting) return;

   const form = new FormData(event.currentTarget);
   const email = String(form.get('email') || '').trim();
   const password = String(form.get('password') || '');
   const fullName = String(form.get('name') || '').trim();
   if (register && !fullName) {
     this.setState({ authError: 'Enter your full name.' });
     return;
   }

   this.setState({ authSubmitting: true, authError: '', authNotice: '' });
   try {
     if (this.props.config.demo) {
       const user = { id: `demo-${role}`, full_name: fullName || email.split('@')[0], role, email, verification_status: 'not verified' };
       save('demo-session', user);
       this.setState({ user, session: user });
       nav(dashboardPath(role));
       this.notify('Signed in to a fictional demo account');
       return;
     }

     if (!this.supabase) throw new Error('Configure Supabase before using live mode.');
     const { data, error } = register
       ? await this.supabase.auth.signUp({ email, password, options: { data: { role, full_name: fullName } } })
       : await this.supabase.auth.signInWithPassword({ email, password });
     if (error) throw error;
     if (!data.session) {
       this.setState({ authNotice: 'Check your inbox for a confirmation link, then sign in.' });
       return;
     }

     const { session } = data;
     const api = new Api(this.props.config, session.access_token);
     const user = await this.loadAccount(api, session.user.id);
     void this.refresh({ session, user });
     nav(dashboardPath(user.role));
     if (user.role !== role && user.role !== 'admin') this.notify(`Signed in to your ${user.role} account.`);
   } catch (error) {
     this.setState({ authError: authErrorMessage(error) });
   } finally {
     this.setState({ authSubmitting: false });
   }
 }

 private async requestPasswordReset() {
   const email = window.prompt('Email address')?.trim();
   if (!email || !this.supabase) return;
   const redirect = new URL(location.pathname, location.origin);
   redirect.searchParams.set('flow', 'recovery');
   const { error } = await this.supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect.href });
   if (error) this.setState({ authError: authErrorMessage(error), authNotice: '' });
   else this.setState({ authError: '', authNotice: 'Check your inbox for a password recovery email.' });
 }

 private async updatePassword(event: React.FormEvent<HTMLFormElement>) {
   event.preventDefault();
   if (!this.supabase || this.state.passwordReset !== 'ready' || this.state.authSubmitting) return;
   const form = new FormData(event.currentTarget);
   const password = String(form.get('password') || '');
   if (password !== form.get('confirmation')) {
     this.setState({ authError: 'The passwords must match.' });
     return;
   }

   this.setState({ authSubmitting: true, authError: '' });
   try {
     const { error } = await this.supabase.auth.updateUser({ password });
     if (error) throw error;
     this.setState({ passwordReset: 'done' });
   } catch (error) {
     this.setState({ authError: authErrorMessage(error) });
   } finally {
     this.setState({ authSubmitting: false });
   }
 }

 private leavePasswordReset(path: string) {
   const url = new URL(location.href);
   url.searchParams.delete('flow');
   url.hash = '';
   history.replaceState(history.state, '', url);
   this.setState({ passwordReset: null, authError: '', authNotice: '' });
   nav(path);
 }

 private passwordResetPage() {
   const { authError, authSubmitting, loading, passwordReset, user } = this.state;
   return <section className="auth"><div className="panel stack">
     <h1>{passwordReset === 'done' ? 'Password updated' : 'Reset your password'}</h1>
     {passwordReset === 'ready' ? <form onSubmit={event => this.updatePassword(event)}>
       <label>New password<input name="password" type="password" minLength={8} autoComplete="new-password" required/></label>
       <label>Confirm new password<input name="confirmation" type="password" minLength={8} autoComplete="new-password" required/></label>
       {authError && <p className="auth-feedback auth-feedback--error" role="alert">{authError}</p>}
       <button type="submit" className="primary" disabled={authSubmitting}>{authSubmitting ? 'Saving…' : 'Save new password'}</button>
     </form> : passwordReset === 'done' ?
       <button type="button" className="primary" onClick={() => this.leavePasswordReset(user ? dashboardPath(user.role) : '/login')}>Continue to Workora</button> :
       <p role="status">{loading ? 'Checking your recovery link…' : 'This recovery link is unavailable. Request a new link from the sign-in page.'}</p>}
     {passwordReset !== 'done' && <button type="button" className="link-btn" onClick={() => this.leavePasswordReset('/login')}>Back to sign in</button>}
   </div></section>;
 }

 demoLogin = (role: Account['role']) => {
   const full_name = role === 'worker' ? 'Arjun Kumar' : role === 'employer' ? 'Greenline Services' : 'Demo reviewer';
   const user = { id: `demo-${role}`, full_name, role, verification_status: 'not verified' };
   save('demo-session', user);
   this.setState({ user, session: user });
   nav(dashboardPath(role));
 };

 async logout() {
   if (!this.props.config.demo && this.supabase) {
     const { error } = await this.supabase.auth.signOut();
     if (error) {
       this.notify(authErrorMessage(error));
       return;
     }
     this.clearLiveSession();
     void this.refresh();
   } else {
     save('demo-session', null);
     this.setState({ user: null, session: null, profile: {}, dialog: null, draft: null });
   }
   nav('/');
 }

 get results(){return matchJobs(this.state.jobs,this.state.filters,this.state.sort)}
 search=async()=>{const text=this.state.command.trim();if(!text)return;this.setState({busy:true});let f=parseIntent(text,this.state.filters);if(f.location!==this.state.filters.location){delete f.lat;delete f.lng;}let provider='Local parser';try{if(!this.props.config.demo&&this.state.user){try{const data=await this.api.function('parse-job-intent',{text,context:this.state.filters});f={...emptyFilters,...this.state.filters,...Object.fromEntries(Object.entries(data).filter(([,v])=>v!==null))};if(f.location!==this.state.filters.location){delete f.lat;delete f.lng;}provider='Gemini';}catch{this.notify('Gemini unavailable — using limited local parser.');}}if(f.location==='Bengaluru'&&this.props.config.demo){f.location='Vajarahalli';this.notify('Demo uses Vajarahalli as the starting point. Change it in filters.');}if(f.intent==='search_jobs'&&!f.location){f.clarification_question=f.clarification_question||'Which area would you like to work in?';}else if(f.location)f.clarification_question=null;if(f.intent==='search_jobs'&&f.location&&!areas[f.location]&&!this.props.config.demo&&this.state.user){try{const g=await this.api.function('geocode-location',{query:f.location});f.lat=g.lat;f.lng=g.lng;}catch{this.notify('Could not geocode area; using exact city/locality filter.');}}if(f.intent==='post_job'&&this.state.user?.role!=='employer'){this.notify('Sign in as an employer to post a job.');this.setState({busy:false});return;}if(f.intent==='update_profile'){this.setState({busy:false});nav('/'+(this.state.user?.role||'worker')+'/profile');return;}if(f.intent==='general_help'){this.setState({busy:false});nav('/faq');return;}this.setState({filters:f,provider,busy:false},()=>{if(f.intent==='apply_for_job'||f.intent==='save_job'){const job=this.results[(f.job_index||1)-1];if(job){if(f.intent==='apply_for_job')this.apply(job);else this.toggleSave(job);}else this.notify('Choose a valid result number.');}else if(f.intent==='check_application_status')nav('/worker/applications');else if(f.intent==='post_job'&&this.state.user?.role==='employer'){this.setState({draft:{title:f.job_title||f.skill,description:f.description||'',required_skills:f.skill,wage_min:f.minimum_wage,wage_period:f.wage_period||'day',locality:f.location,vacancies:f.vacancies||1,working_hours:f.working_hours||''}});nav('/employer/post-job');}else{nav('/jobs');}});if(f.intent==='search_jobs'){const history=[{text,filters:(({lat,lng,...rest})=>rest)(f)},...this.state.history].slice(0,10);this.update('history',history);if(!this.props.config.demo&&this.state.user)await this.api.table('search_history','','POST',{user_id:this.state.user.id,structured_filters:((({lat,lng,...rest})=>rest)(f))});}}catch(e){this.fail(e);this.setState({busy:false})}};
 filter=(name:string,value:any)=>this.setState((s:any)=>({filters:{...s.filters,[name]:value,...(name==='location'?{lat:undefined,lng:undefined,clarification_question:null}:{})}}));
 needWorker(){if(this.state.user?.role==='worker')return true;this.notify('Sign in as a worker to continue.');nav('/login?role=worker');return false;}
 toggleSave=async(job:Job)=>{if(!this.needWorker())return;const exists=this.state.saved.find((s:any)=>s.job_id===job.id&&s.worker_id===this.state.user.id);try{if(this.props.config.demo){this.update('saved',exists?this.state.saved.filter((s:any)=>s.id!==exists.id):[...this.state.saved,{id:uid(),job_id:job.id,worker_id:this.state.user.id}]);}else{await this.api.table('saved_jobs',exists?'id=eq.'+exists.id:'',exists?'DELETE':'POST',exists?undefined:{job_id:job.id,worker_id:this.state.user.id});await this.refresh()}this.notify(exists?'Removed from saved jobs':'Job saved');}catch(e){this.fail(e)}};
 apply=(job:Job)=>{if(!this.needWorker())return;if(this.state.applications.some((a:any)=>a.job_id===job.id&&a.worker_id===this.state.user.id)){this.notify('You have already applied to this job.');return;}this.setState({dialog:job})};
 async confirmApply(e:any){e.preventDefault();const job=this.state.dialog;const cover=String(new FormData(e.currentTarget).get('cover')||'');try{const a={job_id:job.id,worker_id:this.state.user.id,cover_message:cover,status:'submitted'};if(this.props.config.demo){if(job.status!=='published')throw Error('Job is closed');this.update('applications',[...this.state.applications,{...a,id:uid(),applied_at:new Date().toISOString()}]);this.update('notifications',[{id:uid(),user_id:this.state.user.id,title:'Application submitted',message:job.title,is_read:false},...this.state.notifications]);}else{await this.api.table('applications','','POST',a);await this.refresh();}this.setState({dialog:null});this.notify('Application submitted');nav('/worker/applications');}catch(e){this.fail(e)}}
 async changeStatus(a:any,status:string){try{if(this.props.config.demo){this.update('applications',this.state.applications.map((x:any)=>x.id===a.id?{...x,status}:x));this.update('notifications',[{id:uid(),user_id:a.worker_id,title:'Application updated',message:status,is_read:false},...this.state.notifications]);}else{await this.api.rpc('change_application_status',{application_id:a.id,new_status:status});await this.refresh()}this.notify('Application updated')}catch(e){this.fail(e)}}
 async postJob(e:any){e.preventDefault();const f=new FormData(e.currentTarget);const locality=String(f.get('locality'));const [lat,lng]=areas[locality]||[];if(lat==null)return this.notify('Select a supported locality');const title=String(f.get('title'));const wage=Number(f.get('wage_min'));const job={employer_id:this.state.user.id,title,description:String(f.get('description')),required_skills:String(f.get('required_skills')).split(',').map(x=>x.trim().toLowerCase()).filter(Boolean),wage_min:wage,wage_max:wage,wage_period:String(f.get('wage_period')),employment_type:String(f.get('employment_type')),city:'Bengaluru',locality,lat,lng,vacancies:Number(f.get('vacancies')),working_hours:String(f.get('working_hours')),status:'published',availability:'immediate'};try{if(this.props.config.demo){this.update('jobs',[{...job,id:uid(),employer_name:this.state.user.full_name+' (fictional)',created_at:new Date().toISOString(),verified:false},...this.state.jobs]);}else{await this.api.table('jobs','','POST',job);await this.refresh()}this.setState({draft:null});this.notify('Job published');nav('/employer/jobs')}catch(e){this.fail(e)}}
 async jobStatus(job:Job,status:string){try{if(this.props.config.demo)this.update('jobs',this.state.jobs.map((j:Job)=>j.id===job.id?{...j,status}:j));else{await this.api.table('jobs','id=eq.'+job.id,'PATCH',{status});await this.refresh()}this.notify('Listing updated')}catch(e){this.fail(e)}}
 async report(job:Job){if(!this.state.user){nav('/login');return;}const reason=window.prompt('Why are you reporting this listing?');if(!reason?.trim())return;const item={reporter_id:this.state.user.id,reported_job_id:job.id,reason,status:'pending'};try{if(this.props.config.demo)this.update('reports',[...this.state.reports,{...item,id:uid()}]);else{await this.api.table('reports','','POST',item);await this.refresh()}this.notify('Report submitted')}catch(e){this.fail(e)}}
 verificationStatusPage(status: string | null | undefined) {
   return <div className="panel stack">
     <h3>Account verification</h3>
     <p role="status">Status: <strong>{verificationLabel(status)}</strong></p>
     <p>Workora reviews accounts manually and updates this status after review.</p>
     {!this.props.config.demo && <div>
       <button type="button" className="secondary" disabled={this.state.loading} onClick={()=>this.refresh()}>
         {this.state.loading ? 'Checking status…' : 'Refresh status'}
       </button>
     </div>}
   </div>;
 }
 async profileSave(event: React.FormEvent<HTMLFormElement>) {
   event.preventDefault();
   const form = new FormData(event.currentTarget);
   const { user, language } = this.state;
   const name = String(form.get('name') || '').trim();
   const locality = String(form.get('locality') || '').trim();
   const fields = user.role === 'worker'
     ? {
         skills: String(form.get('skills') || '').split(',').map(skill => skill.trim()).filter(Boolean),
         experience_years: Number(form.get('experience')),
         expected_wage: Number(form.get('wage')),
         wage_period: String(form.get('period')),
         availability: String(form.get('availability') || ''),
         bio: String(form.get('bio') || ''),
       }
     : { business_name: String(form.get('business_name') || '').trim(), description: String(form.get('bio') || '') };
   try {
     if (this.props.config.demo) {
       const next = { ...user, full_name: name, locality };
       const profile = { user_id: user.id, ...fields };
       save('demo-session', next);
       save('profile-' + user.id, profile);
       this.setState({ user: next, profile });
     } else {
       const id = encodeURIComponent(user.id);
       await this.api.table('profiles', 'id=eq.' + id, 'PATCH', { full_name: name, locality, preferred_language: language });
       const table = user.role === 'worker' ? 'worker_profiles' : 'employer_profiles';
       const filter = 'user_id=eq.' + id;
       const existing = await this.api.table(table, filter);
       if (existing.length) await this.api.table(table, filter, 'PATCH', fields);
       else await this.api.table(table, '', 'POST', { user_id: user.id, ...fields });
       await this.refresh();
     }
     this.notify('Profile saved');
   } catch (error) {
     this.fail(error);
   }
 }

 voice(featured = false) {
   return <VoiceCommandInput key={this.state.route} value={this.state.command}
     language={this.state.language} onChange={command => this.setState({ command })}
     busy={this.state.busy} onSearch={this.search} featured={featured}/>;
 }

 jobCard(job: Job & { km?: number | null; score?: number }) {
   const saved = this.state.saved.some((item: any) => item.job_id === job.id && item.worker_id === this.state.user?.id);
   const detailsUrl = '#/jobs/' + job.id;
   return <article className="job-card" key={job.id}>
     <div className="job-card-top">
       <span className="trade-icon"><TradeIcon skill={job.required_skills.join(' ') + ' ' + job.title}/></span>
       <span className={job.verified ? 'job-verification is-verified' : 'job-verification'}>
         {job.verified && <BadgeCheck size={14} aria-hidden="true"/>}
         {job.verified ? 'Verified employer' : 'Unverified employer'}
       </span>
       <button type="button" className="icon-btn" aria-label={saved ? 'Unsave job' : 'Save job'}
         aria-pressed={saved} onClick={() => this.toggleSave(job)}>
         <Bookmark size={20} strokeWidth={1.7} fill={saved ? 'currentColor' : 'none'} aria-hidden="true"/>
       </button>
     </div>
     <div className="job-top">
       <h3><a href={detailsUrl}>{job.title}</a></h3>
       <p>{job.employer_name || 'Employer'}</p>
     </div>
     <p className="job-location"><MapPin size={15} aria-hidden="true"/>
       <span>{job.locality}, {job.city}{job.km != null && ' · ' + job.km.toFixed(1) + ' km'}</span>
     </p>
     <p className="job-pay">
       {money(job.wage_min)}{job.wage_max > job.wage_min && '–' + money(job.wage_max)}
       <small> / {job.wage_period}</small>
     </p>
     <div className="chips">
       <span>{job.employment_type}</span>
       <span>{job.required_skills.join(', ')}</span>
       {job.score != null && this.state.filters.skill && <span className="match">{job.score}% match</span>}
     </div>
     <div className="job-actions">
       <a className="secondary" href={detailsUrl}>Details</a>
       <button type="button" className="primary" onClick={() => this.apply(job)}>Apply →</button>
     </div>
   </article>;
 }

 header() {
   const { user, route, language, mobile, theme } = this.state;
   const dashboard = user ? '#' + dashboardPath(user.role) : '#/login';
   const themeLabel = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
   const links = [
     ['/jobs', this.tr('Find jobs', 'काम खोजें')],
     ['/employers', 'For employers'],
     ['/how-it-works', 'How it works'],
     ['/about', 'About'],
   ];
   return <>
     <a className="skip-link" href="#main-content" onClick={event => {
       event.preventDefault();
       document.getElementById('main-content')?.focus();
     }}>Skip to content</a>
     <header className="site-header">
       <div className="site-header-inner">
         <Brand/>
         <nav id="main-navigation" className={mobile ? 'open' : undefined} aria-label="Main navigation">
           {links.map(([href, label]) => <a key={href} href={'#' + href} onClick={() => this.setState({ mobile: false })}
             aria-current={route === href || route.startsWith(href + '/') ? 'page' : undefined}>{label}</a>)}
           {user
             ? <a className="mobile-dashboard" href={dashboard}>Dashboard</a>
             : <a className="mobile-register" href="#/register">Get started <ArrowUpRight size={14}/></a>}
         </nav>
         <div className="header-actions">
           <div className="language-select">
             <Languages size={16} aria-hidden="true"/>
             <select aria-label="Language" value={language} onChange={event => {
               const selected = event.target.value;
               this.setState({ language: selected });
               save('lang', selected);
             }}><option value="en">EN</option><option value="hi">हिन्दी</option></select>
           </div>
           <button type="button" className="icon-btn theme-toggle" aria-label={themeLabel} title={themeLabel}
             onClick={this.toggleTheme}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>
           {user ? <>
             <a className="primary header-dashboard" href={dashboard}>Dashboard</a>
             <button type="button" className="link-btn" onClick={() => this.logout()}>Logout</button>
           </> : <>
             <a className="header-login" href="#/login">Login</a>
             <a className="primary header-register" href="#/register">Get started <ArrowUpRight size={14}/></a>
           </>}
         </div>
         <button type="button" className="mobile-menu icon-btn" aria-label={mobile ? 'Close menu' : 'Open menu'}
           aria-expanded={mobile} aria-controls="main-navigation" onClick={() => this.setState({ mobile: !mobile })}>
           {mobile ? <X size={22}/> : <Menu size={22}/>}
         </button>
       </div>
       {this.props.config.demo && <div className="mode">Demo mode · fictional listings</div>}
     </header>
   </>;
 }

 home() {
   const latestJobs = matchJobs(this.state.jobs, emptyFilters, 'recent').slice(0, 3);
   return <>
     <section className="hero">
       <div className="hero-copy">
         <p className="hero-location"><MapPin size={15} aria-hidden="true"/> Bengaluru, India</p>
         <h1 lang={this.state.language === 'hi' ? 'hi' : undefined}>
           {this.tr('Find local work', 'अपने पास काम खोजें')}<br/>
           <em>{this.tr('with your voice.', 'अपनी आवाज़ से।')}</em>
         </h1>
         <p className="hero-description">{this.tr(
           'Say what kind of work you want, where, and how much you’d like to earn.',
           'बताइए कि आपको कौन सा काम, किस इलाके में और कितनी मज़दूरी पर चाहिए।',
         )}</p>
         {this.voice(true)}
       </div>
       <figure className="hero-visual">
         <img src={heroPhoto} alt="An electrical technician speaking into his phone outside his workshop."
           width="1080" height="1350" fetchPriority="high"/>
         <figcaption>
           <span className="caption-icon"><AudioLines size={22} strokeWidth={1.6} aria-hidden="true"/></span>
           <span><small>Example search</small><q>Electrician work near me, ₹800 a day.</q></span>
         </figcaption>
       </figure>
     </section>
     <section className="home-section" aria-labelledby="trades-heading">
       <div className="section-heading">
         <h2 id="trades-heading">{this.tr('Browse by trade', 'अपने हुनर से खोजें')}</h2>
         <a className="text-link" href="#/jobs">View all jobs <ArrowRight size={17} aria-hidden="true"/></a>
       </div>
       <div className="category-grid">{categories.map((category, index) =>
         <button type="button" key={category} className="category" onClick={() => {
           this.setState({ filters: { ...emptyFilters, skill: category.toLowerCase() } });
           nav('/jobs');
         }}>
           <span className="trade-icon"><TradeIcon skill={category}/></span>
           <span className="category-label"><strong>{category}</strong><small lang="hi">{hindiTrades[index]}</small></span>
           <ArrowUpRight className="category-arrow" size={15} strokeWidth={1.6} aria-hidden="true"/>
         </button>
       )}</div>
     </section>
     {(latestJobs.length > 0 || !this.state.loading) && <section className="home-section" aria-labelledby="latest-heading">
       <div className="section-heading">
         <h2 id="latest-heading">Latest jobs</h2>
         <a className="text-link" href="#/jobs">Explore listings <ArrowRight size={17} aria-hidden="true"/></a>
       </div>
       {latestJobs.length
         ? <div className="jobs-grid">{latestJobs.map(job => this.jobCard(job))}</div>
         : <div className="panel empty">There are no published listings right now.</div>}
     </section>}
     <section className="home-section home-how" aria-labelledby="how-heading">
       <h2 id="how-heading">How it works</h2>
       <div className="three">
         <div><span className="trade-icon"><AudioLines size={21} aria-hidden="true"/></span><h3>Speak</h3><p>Tell Workora the trade, area and pay you’re looking for.</p></div>
         <div><span className="trade-icon"><SlidersHorizontal size={21} aria-hidden="true"/></span><h3>Review</h3><p>Check your transcript and adjust the search filters.</p></div>
         <div><span className="trade-icon"><BriefcaseBusiness size={21} aria-hidden="true"/></span><h3>Apply</h3><p>Read the listing and send an application when it fits.</p></div>
       </div>
     </section>
     <section className="home-section home-faq" aria-labelledby="faq-heading">
       <h2 id="faq-heading">Questions</h2>
       <div>{faq.map(([question, answer]) =>
         <details key={question}><summary>{question}</summary><p>{answer}</p></details>
       )}</div>
     </section>
   </>;
 }
 filterPanel(){const f=this.state.filters;return <div className="panel filters"><h3>Search requirements</h3>{f.clarification_question&&<p className="hint">{f.clarification_question}</p>}<div className="filter-grid"><label>Skill<select value={f.skill} onChange={e=>this.filter('skill',e.target.value)}><option value="">Any skill</option>{categories.map(c=><option key={c} value={c.toLowerCase()}>{c}</option>)}</select></label><label>Location<select value={f.location} onChange={e=>this.filter('location',e.target.value)}><option value="">All areas</option>{!Object.keys(areas).includes(f.location)&&f.location&&<option>{f.location}</option>}{Object.keys(areas).map(a=><option key={a}>{a}</option>)}</select></label><label>Radius<select value={f.radius_km} onChange={e=>this.filter('radius_km',+e.target.value)}>{Array.from(new Set([2,5,10,20,50,f.radius_km])).sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} km</option>)}</select></label><label>Minimum wage<input type="number" min="0" value={f.minimum_wage} onChange={e=>this.filter('minimum_wage',+e.target.value)}/></label><label>Wage period<select value={f.wage_period} onChange={e=>this.filter('wage_period',e.target.value)}><option value="">Any</option><option value="day">Daily</option><option value="month">Monthly</option><option value="hour">Hourly</option></select></label><label>Employment<select value={f.employment_type} onChange={e=>this.filter('employment_type',e.target.value)}><option value="">Any</option><option>full-time</option><option>part-time</option><option>contract</option></select></label></div><div className="row"><button className="secondary" onClick={()=>{if(!navigator.geolocation)return this.notify('Location unavailable');navigator.geolocation.getCurrentPosition(p=>this.setState((s:any)=>({filters:{...s.filters,location:'Current location',lat:p.coords.latitude,lng:p.coords.longitude}})),()=>this.notify('Location denied. Choose an area manually.'))}}>⌖ Use my location</button><button className="link-btn" onClick={()=>this.setState({filters:{...emptyFilters}})}>Reset filters</button><small>Parser: {this.state.provider}</small></div></div>}
 map(jobs:any[]){const pins=jobs.filter(j=>Number.isFinite(j.lat)&&Number.isFinite(j.lng));const StreetMap=this.props.StreetMap;if(StreetMap)return <div className="panel"><h3>Nearby jobs · map</h3><StreetMap jobs={pins}/><p className="small">Approximate straight-line distances, not travel distances.</p></div>;return <div className="panel"><h3>Nearby jobs · Bengaluru</h3><p className="small">Schematic map • approximate positions, not a street map. Distances are straight-line.</p><div className="map"><div className="map-grid"/>{pins.map((j,i)=><a key={j.id} title={`${j.title} · ${j.locality}`} aria-label={j.title} href={'#/jobs/'+j.id} className="pin" style={{left:`${Math.max(5,Math.min(95,(j.lng-77.50)/.29*90+5))}%`,top:`${Math.max(5,Math.min(95,(13.01-j.lat)/.20*90+5))}%`}}>{i+1}</a>)}</div><p><a href="https://www.openstreetmap.org/#map=12/12.92/77.60" target="_blank" rel="noreferrer">Open street map ↗</a> · © OpenStreetMap contributors</p><div className="map-list">{pins.map((j,i)=><a key={j.id} href={'#/jobs/'+j.id}>{i+1}. {j.title} — {j.locality}</a>)}</div></div>}

 jobsPage(forceMap = false) {
   const results = this.results;
   const showMap = forceMap || this.state.view === 'map';
   return <section className="inner jobs-page">
     <h1>{this.tr('Find jobs near you', 'अपने पास काम खोजें')}</h1>
     {this.voice()}
     <div className="listing-layout">
       {this.filterPanel()}
       <div className="listing-results">
         <div className="section-heading results-toolbar">
           <h2>{results.length} matching {this.props.config.demo ? 'demo ' : ''}{results.length === 1 ? 'job' : 'jobs'}</h2>
           <div className="row">
             <select aria-label="Sort jobs" value={this.state.sort} onChange={event => this.setState({ sort: event.target.value })}>
               {[['best', 'Best match'], ['nearest', 'Nearest'], ['wage', 'Highest wage'], ['recent', 'Most recent'], ['verified', 'Verified employers']].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
             </select>
             {!forceMap && <button type="button" className="secondary" onClick={() => this.setState({ view: showMap ? 'list' : 'map' })}>{showMap ? 'List view' : 'Map view'}</button>}
           </div>
         </div>
         {showMap ? this.map(results) : results.length
           ? <div className="jobs-grid">{results.map(job => this.jobCard(job))}</div>
           : <div className="panel empty"><Search size={24} aria-hidden="true"/><h3>No matching jobs</h3><p>Try a wider radius or a lower minimum wage.</p></div>}
       </div>
     </div>
   </section>;
 }
 detail(id:string){const j=this.state.jobs.find((x:Job)=>x.id===id);return j?<section className="inner"><a href="#/jobs">← Back to jobs</a><div className="detail-grid"><div className="panel"><div className="eyebrow">{j.verified?'VERIFIED EMPLOYER':'UNVERIFIED EMPLOYER'}</div><h1>{j.title}</h1><p>{j.employer_name} · {j.locality}</p><h2>{money(j.wage_min)} / {j.wage_period}</h2><h3>About the job</h3><p>{j.description}</p><h3>Requirements</h3><p>{j.required_skills.join(', ')} · {j.working_hours} · {j.vacancies} vacancies</p><p>Never pay a fee to apply. Verify job terms and workplace safety.</p><button className="secondary" onClick={()=>this.report(j)}>Report listing</button></div><div>{this.jobCard(j)}<a href={`https://www.openstreetmap.org/?mlat=${j.lat}&mlon=${j.lng}#map=15/${j.lat}/${j.lng}`} target="_blank" rel="noreferrer">View location on OpenStreetMap ↗</a></div></div></section>:<section><h2>Job not found</h2><a href="#/jobs">Return to listings</a></section>}
 authPage(register: boolean) {
   const { authRole, authSubmitting, authError, authNotice } = this.state;
   const otherPage = (register ? '#/login' : '#/register') + (authRole ? '?role=' + authRole : '');
   return <section className="auth">
     <div className="panel">
       <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
       <fieldset className="account-picker" disabled={authSubmitting}>
         <legend>{register ? 'What will you use Workora for?' : 'Choose your account type'}</legend>
         <div className="account-options">
           {accountRoles.map(({ role, title, description, icon: Icon }) => <label className="account-option" key={role}>
             <input type="radio" name="account-role" value={role} checked={authRole === role}
               onChange={() => this.setState({ authRole: role, authError: '', authNotice: '' })}/>
             <span className="account-option-body">
               <Icon size={20} aria-hidden="true"/>
               <strong>{title}</strong>
               <small>{description}</small>
             </span>
           </label>)}
         </div>
       </fieldset>
       {authRole && <form key={register ? 'register' : 'login'} onSubmit={event => this.login(event, register)}>
         {register && <label>Full name<input name="name" autoComplete="name" maxLength={150} required/></label>}
         <label>Email<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>
         <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'}
           minLength={register ? 8 : undefined} required/></label>
         {authError && <p className="auth-feedback auth-feedback--error" role="alert">{authError}</p>}
         {authNotice && <p className="auth-feedback" role="status">{authNotice}</p>}
         <button type="submit" className="primary" disabled={authSubmitting}>
           {authSubmitting ? (register ? 'Creating account…' : 'Signing in…') : (register ? 'Create account' : 'Sign in')}
         </button>
       </form>}
       <p className="auth-switch">{register ? 'Already have an account?' : 'New to Workora?'} <a href={otherPage}>
         {register ? 'Sign in' : 'Create an account'}
       </a></p>
       {!register && authRole && !this.props.config.demo && <button type="button" className="link-btn auth-recovery"
         onClick={() => this.requestPasswordReset()}>Request password reset</button>}
       {this.props.config.demo && <>
         <div className="divider"/>
         <p className="small">Explore a fictional account with a demo login.</p>
         <div className="stack">{(['worker', 'employer', 'admin'] as const).map(role =>
           <button type="button" key={role} className="secondary" onClick={() => this.demoLogin(role)}>Enter {role} demo →</button>)}</div>
       </>}
     </div>
   </section>;
 }

 dashboard(role:string,page:string){const u=this.state.user;if(!u&&this.state.loading)return <section className="inner"><h2>Opening your dashboard…</h2></section>;if(!u||u.role!==role)return <section className="inner"><h2>Access restricted</h2><p>Sign in with the appropriate role.</p><a className="primary" href={role==='admin'?'#/login':'#/login?role='+role}>Login</a></section>;const ownJobs=this.state.jobs.filter((j:Job)=>j.employer_id===u.id);const apps=this.state.applications.filter((a:any)=>role==='worker'?a.worker_id===u.id:role==='employer'?ownJobs.some((j:Job)=>j.id===a.job_id):true);const saved=this.state.saved.filter((s:any)=>s.worker_id===u.id);const profile=this.props.config.demo?store('profile-'+u.id,{}):this.state.profile;let content:any;switch(page){case 'assistant': content=<>{this.voice()}{this.filterPanel()}</>;break;case 'map':content=this.jobsPage(true);break;case 'saved':content=<div className="jobs-grid">{this.state.jobs.filter((j:Job)=>saved.some((s:any)=>s.job_id===j.id)).map((j: Job) => this.jobCard(j))}{!saved.length&&<p>No saved jobs yet.</p>}</div>;break;case 'applications':case 'applicants':content=<div className="stack">{apps.map((a:any)=><div key={a.id} className="panel record"><div><h3>{this.state.jobs.find((j:Job)=>j.id===a.job_id)?.title||'Job listing'}</h3><p>{a.cover_message||'No message'} · {a.status}</p>{role==='employer'&&<small>Applicant: {a.worker_id}</small>}</div>{role==='worker'?(!['withdrawn','rejected','completed'].includes(a.status)&&<button className="secondary" onClick={()=>this.changeStatus(a,'withdrawn')}>Withdraw</button>):<select aria-label="Application status" value={a.status} onChange={e=>this.changeStatus(a,e.target.value)}>{statuses.filter(s=>s!=='withdrawn'||a.status==='withdrawn').map(s=><option key={s}>{s}</option>)}</select>}</div>)}{!apps.length&&<div className="panel empty">No applications yet.</div>}</div>;break;case 'post-job':{const d=this.state.draft||{};content=<>{this.voice()}<form className="panel form-grid" key={JSON.stringify(d)} onSubmit={e=>this.postJob(e)}><label>Job title<input name="title" required defaultValue={d.title}/></label><label>Required skills (comma-separated)<input name="required_skills" required defaultValue={d.required_skills}/></label><label>Location<select name="locality" defaultValue={d.locality||'Vajarahalli'}>{Object.keys(areas).map(a=><option key={a}>{a}</option>)}</select></label><label>Wage<input name="wage_min" type="number" min="1" required defaultValue={d.wage_min}/></label><label>Wage period<select name="wage_period" defaultValue={d.wage_period||'day'}><option>day</option><option>month</option><option>hour</option></select></label><label>Employment type<select name="employment_type"><option>full-time</option><option>part-time</option><option>contract</option></select></label><label>Vacancies<input name="vacancies" type="number" min="1" defaultValue={d.vacancies||1}/></label><label>Working hours<input name="working_hours" required defaultValue={d.working_hours||'8 hours'}/></label><label className="wide">Description<textarea name="description" required defaultValue={d.description}/></label><button className="primary wide">Confirm & publish job</button></form></>;break;}case 'jobs':content=<div className="stack">{(role==='admin'?this.state.jobs:ownJobs).map((j:Job)=><div className="panel record" key={j.id}><div><h3>{j.title}</h3><p>{j.locality} · {j.status}</p></div><button className="secondary" onClick={()=>this.jobStatus(j,j.status==='published'?(role==='admin'?'suspended':'closed'):'published')}>{j.status==='published'?'Close listing':'Publish'}</button></div>)}</div>;break;case 'profile':content=<form className="panel form-grid" onSubmit={e=>this.profileSave(e)}><label>Full name<input name="name" required defaultValue={u.full_name}/></label><label>Locality<input name="locality" defaultValue={u.locality||''}/></label>{role==='worker'?<><label>Skills<input name="skills" defaultValue={profile.skills?.join(', ')||''}/></label><label>Years of experience<input name="experience" type="number" min="0" defaultValue={profile.experience_years||0}/></label><label>Expected wage<input name="wage" type="number" min="0" defaultValue={profile.expected_wage||800}/></label><label>Period<select name="period" defaultValue={profile.wage_period||'day'}><option>day</option><option>month</option><option>hour</option></select></label><label>Availability<input name="availability" defaultValue={profile.availability||'immediate'}/></label></>:<label>Business name<input name="business_name" required defaultValue={profile.business_name||u.full_name}/></label>}<label className="wide">Bio / description<textarea name="bio" defaultValue={profile.bio||profile.description||''}/></label><button className="primary wide">Save profile</button></form>;break;case 'verification':content=this.verificationStatusPage(u.verification_status);break;case 'notifications':content=<div className="stack">{this.state.notifications.filter((n:any)=>n.user_id===u.id).map((n:any)=><div className="panel" key={n.id}><h3>{n.title}</h3><p>{n.message}</p></div>)}</div>;break;case 'settings':content=<div className="panel"><h3>Preferred language</h3><button className="secondary" onClick={()=>{const l=this.state.language==='en'?'hi':'en';save('lang',l);this.setState({language:l})}}>Switch English / Hindi</button><p><a href="#/privacy">Privacy policy</a></p></div>;break;case 'verifications':case 'users':content=<div className="stack">{(this.props.config.demo ? [
    {id:'demo-worker',full_name:'Arjun Kumar',role:'worker',verification_status:'not verified'},
    {id:'demo-employer',full_name:'Greenline Services',role:'employer',verification_status:'not verified'},
  ] : this.state.users).map((user:any)=><div className="panel record" key={user.id}>
    <div><h3>{user.full_name}</h3><p>{user.role} · {verificationLabel(user.verification_status)}</p><small>{user.id}</small></div>
  </div>)}</div>;break;case 'reports':content=<div className="stack">{this.state.reports.map((r:any)=><div className="panel" key={r.id}>{r.reason} · {r.status}</div>)}</div>;break;default:content=<><div className="stats">{(role==='worker'?[[saved.length,'Saved jobs'],[apps.length,'Applications'],[this.state.jobs.filter((j:Job)=>j.status==='published').length,'Available jobs']]:role==='employer'?[[ownJobs.length,'Your listings'],[apps.length,'Applicants'],[apps.filter((a:any)=>a.status==='accepted').length,'Accepted']]:[[this.state.jobs.length,'Listings'],[this.state.applications.length,'Applications'],[this.state.users.length,'Accounts']]).map(([n,l])=><div className="panel" key={String(l)}><h2 className="green">{n}</h2><p>{l}</p></div>)}</div>{role==='worker'?<>{this.voice()}<h2>Recommended jobs</h2><div className="jobs-grid">{this.results.slice(0,3).map(j => this.jobCard(j))}</div><h3>Recent searches</h3>{this.state.history.map((h:any,i:number)=><button key={i} className="secondary" onClick={()=>{this.setState({filters:h.filters});nav('/jobs')}}>{h.text}</button>)}</>:role==='employer'?<><a className="primary" href="#/employer/post-job">+ Post a job</a>{this.voice()}</>:<p>View accounts and manage job reports using the navigation.</p>}</>}
 return <div className="dashboard"><aside><div className="eyebrow">{role.toUpperCase()} WORKSPACE</div>{roleLinks[role].map(([p,l])=><a key={p} className={(page===p||(!page&&p==='dashboard'))?'active':''} href={'#/'+role+(p?'/'+p:'')}>{l}</a>)}</aside><div className="dash-content"><div className="eyebrow">WORKORA / {role.toUpperCase()}</div><h1>{page==='dashboard'||!page?'Hello, '+u.full_name:roleLinks[role].find(x=>x[0]===page)?.[1]||'Dashboard'}</h1>{content}</div></div>}
 publicPage(route:string){return <section className="inner prose"><h1>{pageTitles[route]}</h1>{route==='/faq'?faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>):route==='/contact'?<form className="panel stack" onSubmit={async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));try{if(this.props.config.demo){this.notify('Demo message recorded locally');save('contact',[...store('contact',[]),f]);}else{await this.api.request('/rest/v1/contact_messages','POST',f,{Prefer:'return=minimal'});this.notify('Message submitted');}}catch(err){this.fail(err)}}}><label>Name<input name="name" required/></label><label>Email<input type="email" name="email" required/></label><label>Subject<input name="subject" required/></label><label>Message<textarea name="message" required/></label><button className="primary">Send message</button></form>:route==='/privacy'?<div className="panel"><p>Draft MVP privacy notice. Workora processes account, profile, application and optional location data to provide job matching. Location is requested with permission. Your browser’s speech recognition service may process microphone audio. Wispr Flow processes dictation entered through its shortcut under its own terms. When Gemini is configured, it receives the job commands signed-in users submit. Do not submit sensitive identity information in voice commands.</p><p>Workora records your verification status after a manual account review. Demo mode stores fictional data in your browser; clear site storage to remove it. Before public launch, the operator must provide retention, deletion, contact and legal information.</p></div>:route==='/terms'?<div className="panel"><p>Draft MVP terms. Workora connects job seekers and employers and does not guarantee employment or verify all listings. Users must provide accurate information, respect others, and avoid fraud, fees for applications and unsafe work. Confirm the terms of employment independently. Demo data is fictional. Production terms require legal review.</p></div>:<div className="panel"><h2>{route==='/employers'?'Find skilled workers close to your business.':'Employment should be as simple as a conversation.'}</h2><p>Workora helps informal and semi-skilled workers discover nearby jobs through accessible natural-language search, matching and applications.</p><div className="three">{[['Speak','Use the microphone or type your request.'],['Match','Search structured skills, pay and location.'],['Connect','Review real listings and confirm your application.']].map(([x,y])=><div key={x}><h3>{x}</h3><p>{y}</p></div>)}</div><a className="primary" href={route==='/employers'?'#/register?role=employer':'#/jobs'}>{route==='/employers'?'Create employer account':'Find jobs'} →</a></div>}</section>}
 render(){const s=this.state;let page:any;const route=s.route;if(s.passwordReset)page=this.passwordResetPage();else if(route==='/')page=this.home();else if(route==='/jobs')page=this.jobsPage();else if(route.startsWith('/jobs/'))page=this.detail(route.split('/')[2]);else if(route==='/login'||route==='/register')page=this.authPage(route==='/register');else if(/^\/(worker|employer|admin)(\/|$)/.test(route)){const [,role,p]=route.split('/');page=this.dashboard(role,p||'');}else if(pageTitles[route])page=this.publicPage(route);else page=<section><h2>Page not found</h2><a href="#/">Home</a></section>;return <>{this.header()}<main id="main-content" tabIndex={-1}>{s.error&&<div className="alert">{s.error} <button className="secondary" onClick={()=>this.refresh()}>Retry</button></div>}{s.loading&&<div className="loading">Loading database records…</div>}{page}</main><footer className="site-footer"><div className="footer-inner"><div><Brand/><p>Local jobs in Bengaluru</p></div><div className="footer-links">{[['/jobs','Find jobs'],['/employers','For employers'],['/how-it-works','How it works'],['/about','About'],['/faq','FAQ'],['/contact','Contact'],['/privacy','Privacy'],['/terms','Terms']].map(([url,label])=><a key={url} href={'#'+url}>{label}</a>)}</div></div></footer>{s.toast&&<div className="toast" role="status">{s.toast}<button aria-label="Dismiss" onClick={()=>this.setState({toast:''})}>×</button></div>}{s.dialog&&<div className="overlay"><div className="panel modal" role="dialog" aria-modal="true" aria-label="Confirm application"><h2>Confirm your application</h2><p>{s.dialog.title} · {s.dialog.locality} · {money(s.dialog.wage_min)}/{s.dialog.wage_period}</p><form onSubmit={e=>this.confirmApply(e)}><label>Optional message (Wispr Flow compatible)<textarea name="cover" placeholder="Tell the employer about your experience"/></label><div className="row"><button type="button" className="secondary" onClick={()=>this.setState({dialog:null})}>Cancel</button><button className="primary">Submit application</button></div></form></div></div>}</>}}
