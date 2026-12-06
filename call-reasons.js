"use strict";
(() => {
 const VERSION=2;
 const categories=[['Sickness / staff cancellations','#61dda0'],['Staffing / replacements','#56a9ff'],['Equipment / technical issues','#ffd36e'],['Booklets / paperwork','#aa8cff'],['Uber / transport','#ff8c7a'],['Shift / roster queries','#70d6c0'],['Other / unclear','#d997d9'],['Not analysed','#8491a9']];
 const source=c=>JSON.stringify([c.problem]);
 const fresh=c=>c.aiReason?.version===VERSION&&c.aiReason.source===source(c)&&Number.isInteger(c.aiReason.category)&&c.aiReason.category>=0&&c.aiReason.category<7;
 function cycle(c){const [y,m,d]=c.date.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d)),day=(t.getUTCDay()+6)%7;t.setUTCDate(t.getUTCDate()-day-(day===0&&timeMinutes(c.start)<540?7:0));return t.toISOString().slice(0,10);}
 // Keyword rules, first match wins, read from the Problem text only. Built from
 // Brendan's own word list plus a pass over 668 real calls from his old
 // timesheets (Dec 2022 - Nov 2026), which is where the device names, slang
 // (bookywook, projo, deci, rivale, bolero, puck, owl, LX) and plurals come from.
 // Order matters: illness words first, so a replacement caused by sickness lands
 // in Sickness, not Staffing ("Andy sick, sent shift offer" -> Sickness).
 // "Cancelled" is checked last, so a cancelled Uber still lands in Transport.
 // Phrases beat single words where they collide: "parking pass" is Booklets,
 // "parking" alone is Transport; "security camera" is Equipment, "security"
 // alone is Other; "truck key" is Equipment, "truck" alone is Transport.
 // Two collisions use lookbehinds: "signal fault" is Transport, not Equipment,
 // and "airport transfer" is Transport, not Equipment. Bare "crew"/"staff"
 // are NOT rules (they appear in almost every note); staffing needs a
 // need-word (cover, replace, spare, extra, floater, rigger). Bare "fcc"/"shs"
 // are NOT rules either (most fcc notes are iTrak/access); only booking/added/
 // need/call phrases count. Anything no rule catches is Other / unclear (6).
 const RULES=[
  [/\bsick\w*|illness|\bill\b|\bflu\b|covid|fever|vomit|gastro|diarrh|migraine|headache|injur|hospital|doctor\w*|surgery|dentist|dental|food poisoning|stomach bug|mental health|anxiety|\bcold\b|influenza|unwell|gout|impinged|absent|\bmia\b|\bawol\b|accident|\bhurt\b|no show|didn'?t show|no visit|can'?t make|cannot make|can'?t do|cannot do|won'?t make|wont make|unavailable|hand injury|hand injured|smacked (her|his|their) head|hit (her|his|their) head|banged (her|his|their) head|called in sick|called off|cancelled shift|cancellation|medical certificate|med cert|sick certificate|called in|phoned in|not coming in|can'?t come in|cannot come in|won'?t make it|unable to attend|off sick|sick leave|personal leave|carer'?s leave|bereavement|family emergency|stress leave|late due illness|about to pop|giving birth|in labou?r|having a baby|dying|\bdied\b|passed away|funeral|pulling out|pulled out|opted out/i,0],
  [/\breplac\w*|\bcover\w*|resourc\w*|redeploy\w*|declin\w*|backfill\w*|\bspare\b|\bstaffing\b|crew needed|need (a )?crew|staff needed|need (a )?staff|need (a |some)?(one|friend|hand|person|body)|get people|need people|find (a |some)?one|more (crew|staff|people)|extra (crew|staff|hands|loader|person)|additional (crew|staff)|agency|first class crew|show support|cross-?hire|labour-?hire|relief|standby|understaffed|undercrewed|short[- ]staffed|short on (crew|staff)|on leave|annual leave|taking leave|shift offer\w*|sent offers|who can do|who does|who'?s helping|who is helping|found someone|replacement found|musical chairs|got crew|sourced crew|added fcc|replacement required|confirming hire|new hire|floater|rigger|lx op|lx operator|lighting op|cam op|camera op|camera operator|needs? help|need help|too much for (him|her|them)|to fill|fill in|(booking|added|need|get|call(?:ed)?|more) (fcc|shs)|(fcc|shs) (cover|replacement)/i,1],
  [/\bmic\w*|microphone|projector\w*|projo|\bproj\b|\bscreen\w*\b|\bsound\b|audio|lighting|\blamp\w*|\bcable\w*|\bwifi\b|wi-?fi|internet|network|faulty|(?<!signal )fault|broken|buzzing|\bbuzz\b|dropout|dropping out|battery|batts?\b|batter\w*|charger|laptop\w*|computer|ipad|tablet\w*|radio|comms|staging|rigging|technical|equipment|\bgear\b|glitch|malfunction|crackling|humming|interference|\bfuse\b|tripped|failed|failure|\bpower\b|headset\w*|earpiece|walkie|intercom|mixer|amplifier|\bamp\b|console|dimmer|generator|aircon|air conditioning|heating|cooling|\blift\b|elevator|toilet|plumbing|\bleak\b|vision|\btv\b|monitor\w*|touch panel|wall point|luci|truck key|alarm|security camera|decimator|\bdeci\w*|ql5|\bbgm\b|background music|routing|transmitter|receiver|\brx\b|speaker system|pa system|speaker (not working|faulty|buzzing|broken)|not working|stopped working|no picture|no sound|no signal|no power|power'?s out|hyperdeck|\bpds\b|dmx|hazer|\bsmoke\b|truss|\blens\b|bolero|rivale|\bpuck\b|capture card|powerboard|power board|\bohm\b|3[- ]phase|three phase|cases|\bstirrup\w*|shot bag|sandbag|ladder|fairy light\w*|totem\w*|drum kit|backline|\blx\b|\bsdi\b|\bowl\b|\bav\b|\bphone\b|reboot\w*|crash\w*|frozen|not responding|won'?t (turn on|boot|start|work)|\bdead\b/i,2],
  [/\bbooklets?\b|bookywook|paperwork|\bforms?\b|\bprint\w*|run sheet\w*|signage|lanyard\w*|handout|flyer|poster\w*|programme|agenda|checklist\w*|waiver\w*|\bmenus?\b|name badge|\bbadge\w*|\bticket\w*|wristband|place card\w*|table plan\w*|seating plan|seating list|certificate\w*|job details|gig details|shift details|no details|no booklet|induction\w*|instructions|\bcontacts\b|contact list\w*|parking pass|qr code\w*|\bqr\b|documentation|venue guide\w*|published shift|not published/i,3],
  [/\buber\w*|\btaxi\w*|\bcabs?\b|transport|shuttle\w*|airport|vehicle\w*|\bflight\w*|parking|\bbus(?:es)?\b|ferr\w*|\btram\w*|\bride\w*|\bcars?\b|\bdriver\w*|chauffeur|\bfuel\b|voucher\w*|cabcharge|\btrains?\b|public transport|\bpt\b|signal fault|metro|travel|getting home|go home|get home|going home|head home|delayed train|running late|staff entry|\bvan\b|\btruck\b|tyre|tire|puncture|drop ?off|dropoff/i,4],
  [/\broster\w*|\bshifts?\b|schedule\w*|timetable\w*|timesheet\w*|overtime|quer\w*|\bpay\b|payroll|payment\w*|payslip|start[- ]time|finish[- ]time|call time|what time|when does|when is|early finish|finish early|lunch break|break time|timing|timing change|double[- ]booked|\bclash\w*|conflict\w*|cancelled job|job cancelled|moved job|reschedul\w*|published|work order|roster issue|extension\w*|m&g|meet and greet|time ?target|workforce|insufficient hours|wrong (month|date|day)|unconfirmed|blew (way )?out|ran over|overrun|\bop\b/i,5],
  [/\bcancel\w*|called off|no-?show/i,0],
 ];
 function classify(problem){const text=String(problem||'');for(const [re,category] of RULES){if(re.test(text))return category;}return 6;}
 window.classifyCallReason=classify; // chart labels: Problem text only
 window.classifyCallReasonFull=function(problem,resolution){return classify((problem||'')+' '+(resolution||''));}; // summary breakdown: Problem + Resolution
 const box=document.createElement('div');box.className='chartbox';
 box.innerHTML='<h3>Call reasons</h3><p>Selected on-call cycle · one primary reason per call</p><div id="reasonChart"></div><p id="reasonStatus" role="status"></p>';
 document.querySelector('#statsPage .charts').append(box);
 const select=document.getElementById('aiCycle'),consent=document.getElementById('aiConsent'),status=document.getElementById('reasonStatus');
 const selected=()=>db.calls.filter(c=>cycle(c)===select.value);
 const visible=()=>!document.getElementById('statsPage').classList.contains('hidden');
 function draw(){const data=categories.map(([name,color])=>({name,color,value:0}));selected().forEach(c=>data[fresh(c)?c.aiReason.category:7].value++);renderChart('reasonChart',data.filter(d=>d.value));}
 async function update(){draw();if(!visible()||!consent.checked){status.textContent='Enable automatic summaries to classify calls.';return;}const pending=selected().filter(c=>!fresh(c));if(!pending.length){status.textContent=selected().length?'Saved call reason classifications. Verify important results against original notes.':'No calls in this cycle.';return;}for(const c of pending){if(!db.calls.includes(c))continue;const original=source(c);c.aiReason={category:classify(c.problem),source:original,version:VERSION,model:'rules',generatedAt:new Date().toISOString()};}save();draw();status.textContent='Saved call reason classifications. Verify important results against original notes.';}
 const oldStats=renderStats;renderStats=function(){oldStats();draw();void update();};
 select.addEventListener('change',()=>{draw();void update();});consent.addEventListener('change',()=>{void update();});
 draw();if(visible())void update();
})();
