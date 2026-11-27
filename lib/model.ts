export interface EventDetails {title:string; date:string; time:string; venue:string; address:string; map:string; schedule:string}
export interface StoryCard {image:string; caption:string}
export interface Invitation {
  id:string; slug:string; published:boolean; bride:string; groom:string; brideInitial:string; groomInitial:string;
  brideFamily:string; groomFamily:string; blessing:string; welcome:string; thanks:string; contact:string; lang:'en'|'te';
  timezone:string; ceremony:EventDetails; reception:EventDetails; events:EventDetails[]; story:StoryCard[];
  showStory:boolean; showReception:boolean; showRsvp:boolean; showDate:boolean; showCeremony:boolean; petals:boolean;
  art:string; artPosition:string; artOpacity:number; music:string; musicEnabled:boolean; loop:boolean;
  gold:string; ivory:string; maroon:string; emerald:string; saffron:string; font:string; speed:number;
}
export const emptyEvent:EventDetails={title:'',date:'',time:'',venue:'',address:'',map:'',schedule:''};
export const sample:Invitation={
  id:'sample',slug:'sita-rama',published:true,bride:'Sita',groom:'Rama',brideInitial:'S',groomInitial:'R',
  brideFamily:'The family of Janaka',groomFamily:'The family of Dasharatha',blessing:'Sri Sita Ramabhyam Namaha',
  welcome:'With the blessings of our families, we joyfully invite you to celebrate our wedding.',thanks:'Your presence and blessings will mean the world to us.',
  contact:'',lang:'en',timezone:'Asia/Kolkata',ceremony:{...emptyEvent,title:'Wedding Ceremony',date:'2027-02-14',time:'09:30',venue:'The Temple Courtyard',address:'Hyderabad, Telangana'},
  reception:{...emptyEvent,title:'Wedding Reception',date:'2027-02-14',time:'19:00',venue:'The Temple Courtyard',address:'Hyderabad, Telangana',schedule:'7:00 PM · Welcome\n8:00 PM · Dinner'},
  events:[],story:[],showStory:false,showReception:true,showRsvp:true,showDate:true,showCeremony:true,petals:true,
  art:'/sita-rama.webp',artPosition:'50% 42%',artOpacity:1,music:'',musicEnabled:false,loop:true,
  gold:'#d6b677',ivory:'#faf1de',maroon:'#501923',emerald:'#102820',saffron:'#e8a35c',font:'Georgia',speed:1
};
export function eventTime(event:EventDetails,zone:string) {
  const desired=Date.parse(event.date+'T'+event.time+':00Z');
  if (!Number.isFinite(desired)) return NaN;
  try {
    const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    let time=desired;
    for(let pass=0;pass<3;pass++){
      const parts=Object.fromEntries(formatter.formatToParts(time).map(p=>[p.type,p.value]));
      const observed=Date.parse(parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute+':'+parts.second+'Z');
      if(observed===desired) return time;
      time+=desired-observed;
    }
  } catch { return NaN; }
  return NaN;
}
