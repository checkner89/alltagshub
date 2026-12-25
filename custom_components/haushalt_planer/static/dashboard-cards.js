import {DASHBOARD_CARD_CSS} from './design-rules.js?v=0.91.0-beta.4';

const definitions={
    tasks:['Meine Aufgaben','My tasks','clipboard-check-outline','my-tasks'],
    calendar:['Familienkalender','Family calendar','calendar-month-outline','week'],
    meals:['Essensplanung','Meal plan','silverware-fork-knife','meals'],
    shopping:['Einkaufsliste','Shopping list','cart-outline','shopping'],
    progress:['Familienfortschritt','Family progress','chart-donut','stats'],
    pantry:['Vorräte','Pantry','food-apple-outline','pantry'],
    maintenance:['Wartung','Maintenance','tools','maintenance'],
    family:['Familienübersicht','Family overview','account-group-outline','people-view']
};
const options={
    tasks:[['week','Diese Woche und überfällig','This week and overdue'],['today','Heute und überfällig','Today and overdue']],
    calendar:[['week','Nächste sieben Tage','Next seven days'],['today','Heute','Today']],
    meals:[['week','Nächste sieben Tage','Next seven days'],['today','Heute','Today']],
    pantry:[['all','Alle Vorräte','All stock'],['low','Unter Mindestbestand','Below minimum'],['expiry','MHD bis in 7 Tagen','Best before within 7 days']],
    maintenance:[['soon','Überfällig und nächste 30 Tage','Overdue and next 30 days'],['all','Alle offenen Wartungen','All pending maintenance']],
    family:[['all','Alle Personen','Everyone'],['available','Ohne Abwesende','Exclude absent people']],
    progress:[['all','Gesamt und pro Person','Total and by person'],['total','Nur Gesamtstand','Total only']]
};
const language=h=>String(h?.locale?.language||h?.language||globalThis.navigator?.language||'en').startsWith('de')?0:1;
const tag=key=>'alltagshub-'+key+'-card';
const text=(el,name,value,cls)=>{
    const node=el.ownerDocument.createElement(name);
    if(value!=null)node.textContent=String(value);
    if(cls)node.className=cls;
    el.append(node);
    return node;
};
export function cardConfig(kind,input){
    if(!input||typeof input!=='object'||!Object.hasOwn(definitions,kind))throw Error('Invalid Alltagshub configuration');
    const config={title:'',limit:5,compact:false,show_link:true,show_done:false,filter:options[kind]?.[0][0],calendars:[],list_id:'*',...input};
    if(typeof config.title!=='string'||config.title.length>100||!Number.isInteger(config.limit)||config.limit<1||config.limit>20||
        ['compact','show_link','show_done'].some(k=>typeof config[k]!=='boolean')||
        options[kind]&&!options[kind].some(row=>row[0]===config.filter)||
        typeof config.list_id!=='string'||config.list_id.length>100||
        !Array.isArray(config.calendars)||config.calendars.length>20||new Set(config.calendars).size!==config.calendars.length||
        config.calendars.some(id=>typeof id!=='string'||!/^calendar\.[a-z0-9_]{1,200}$/.test(id)))throw Error('Invalid Alltagshub card options');
    return config;
}

// Batch adjacent cards, but never cache household data across refreshes or users.
const batches=new WeakMap(),streams=new WeakMap();
function request(h,kind){
    const key=h.connection||h;
    let group=batches.get(key);
    if(!group||group.uid!==h.user.id){
        group={uid:h.user.id,views:new Set()};
        batches.set(key,group);
        group.promise=Promise.resolve().then(()=>{
            if(batches.get(key)===group)batches.delete(key);
            if(h.user?.id!==group.uid)throw Error('Stale account');
            return h.callWS({type:'haushalt_planer/dashboard',payload:{action:'cards',views:[...group.views]}});
        });
    }
    group.views.add(kind);
    return group.promise;
}
function readCalendars(h,calendars){
    // HA allows one concurrent calendar read per user. Reuse an identical in-flight read.
    const key=h.connection||h,uid=h.user.id,id=JSON.stringify([uid,calendars]);
    const prior=streams.get(key);
    if(prior?.id===id)return prior.promise;
    const promise=(prior?.promise||Promise.resolve()).catch(()=>{}).then(()=>{
        if(h.user?.id!==uid)throw Error('Stale account');
        return h.callWS({type:'haushalt_planer/calendar_read',payload:{calendars,rolling:true}});
    }).finally(()=>{if(streams.get(key)?.promise===promise)streams.delete(key)});
    streams.set(key,{promise,id});
    return promise;
}
function datePlus(day,n){
    const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);
}
function localTime(value,zone){
    if(value.length===10)return value;
    const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));
    const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;
}
export function cardView(kind,config,data,h,calendar){
    const lang=language(h),t=(de,en)=>lang?en:de;
    const day=value=>value===data.today?t('Heute','Today'):new Intl.DateTimeFormat(lang?'en-GB':'de-DE',
        {timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value+'T12:00:00Z'));
    const output={rows:[],notice:'',empty:t('Keine Einträge für diese Auswahl.','No entries for this selection.')};
    const row=(name,...info)=>output.rows.push({name,info:info.filter(Boolean).join(' · ')});
    const rows=data[kind],today=data.today;
    if(rows===undefined&&kind!=='family')return {...output,empty:t('Modul in Alltagshub deaktiviert.','Module disabled in Alltagshub.')};
    switch(kind){
    case 'tasks':
        if(!data.linked)output.empty=t('Verknüpfe dein HA-Konto mit einer Person in Alltagshub.','Link your HA account to a person in Alltagshub.');
        for(const x of rows)if((config.show_done||!x.done)&&(config.filter!=='today'||x.date<=today))
            row(x.name,day(x.date),x.done?t('Erledigt','Done'):x.date<today?t('Überfällig','Overdue'):'');
        break;
    case 'calendar':{
        if(!calendar){output.empty=t('Wähle Kalender im Karteneditor oder in Alltagshub.','Choose calendars in the editor or in Alltagshub.');break;}
        if(calendar.failed?.length)output.notice=t('Einige Quellen sind nicht erreichbar.','Some calendars are unavailable.');
        const zone=h.config?.time_zone||'UTC',end=datePlus(today,config.filter==='today'?1:7);
        const events=calendar.events.map(x=>({...x,local:localTime(x.start,zone),until:localTime(x.end,zone)}));
        events.sort((a,b)=>a.local.localeCompare(b.local));
        for(const x of events){
            if(x.local.slice(0,10)>=end||x.until<=today+'T00:00'&&x.until.length>10||x.until.length===10&&x.until<=today)continue;
            const source=h.states?.[x.calendar]?.attributes?.friendly_name||x.calendar;
            row(x.summary||t('Termin','Event'),day(x.local.slice(0,10)),x.local.length===10?t('Ganztägig','All day'):x.local.slice(11),source);
        }
        break;
    }
    case 'meals':{
        const slots={breakfast:t('Frühstück','Breakfast'),lunch:t('Mittagessen','Lunch'),dinner:t('Abendessen','Dinner'),snack:'Snack'};
        for(const x of rows)if(config.filter!=='today'||x.date===today)row(x.title,day(x.date),slots[x.slot]);
        break;
    }
    case 'shopping':{
        const names=new Map(data.lists.map(l=>[l.id,l.name]));
        if(!['*',''].includes(config.list_id)&&!names.has(config.list_id))output.empty=t('Liste nicht verfügbar. Wähle eine andere Liste.','List unavailable. Choose another list.');
        for(const x of [...rows].sort((a,b)=>Number(a.done)-Number(b.done))){
            if(config.list_id!=='*'&&config.list_id!==x.list_id||x.done&&!config.show_done)continue;
            row(x.name,x.quantity,config.list_id==='*'&&names.get(x.list_id),x.done&&t('Erledigt','Done'));
        }
        break;
    }
    case 'progress':
        output.total=rows;
        if(config.filter!=='total')for(const x of data.members)output.rows.push({name:x.name,progress:x});
        break;
    case 'family':
        for(const x of data.members)if(config.filter!=='available'||!x.away)
            row(x.name,x.away&&t('Abwesend','Away'),x.open_today+' '+t('heute offen','open today'),x.done+'/'+x.total+' '+t('diese Woche','this week'));
        break;
    case 'pantry':
        for(const x of [...rows].sort((a,b)=>(a.expiry||'z').localeCompare(b.expiry||'z'))){
            if(config.filter==='low'&&!x.low||config.filter==='expiry'&&(!x.expiry||x.expiry>datePlus(today,7)||!x.quantity))continue;
            const unit=x.unit==='piece'?t('Stk.','pcs'):x.unit==='pack'?t('Pack.','pack'):x.unit;
            row(x.name,Number(x.quantity).toLocaleString(lang?'en-GB':'de-DE')+' '+unit,
                x.expiry&&(t('MHD ','Best before ')+day(x.expiry)),x.low&&t('Unter Mindestbestand','Low stock'));
        }
        break;
    case 'maintenance':
        for(const x of rows)if(config.filter==='all'||x.status!=='planned')
            row(x.name,day(x.due),x.room_name,x.status==='overdue'&&t('Überfällig','Overdue'));
        break;
    }
    output.more=Math.max(0,output.rows.length-config.limit);
    output.rows=output.rows.slice(0,config.limit);
    return output;
}

class CardBase extends HTMLElement {
    constructor(){
        super();this.attachShadow({mode:'open'});this.generation=0;
        text(this.shadowRoot,'style',DASHBOARD_CARD_CSS);
        this.root=text(this.shadowRoot,'div');
    }
    t(de,en){return language(this._hass)?en:de;}
    set hass(h){
        const id=JSON.stringify([h?.user?.id,h?.user?.is_admin,language(h),h?.config?.time_zone,h?.connection?.connected]);
        const changed=id!==this.identity||h?.connection!==this._hass?.connection;
        this.identity=id;this._hass=h;
        if(changed)this.reset();
    }
    setConfig(input){
        const config=cardConfig(this.kind,input);
        if(JSON.stringify(input)===JSON.stringify(this.source))return;
        this.source={...input};this.config=config;this.reset();
    }
    connectedCallback(){this.reset();}
    disconnectedCallback(){this.generation++;clearTimeout(this.timer);this.root.replaceChildren();}
    get ready(){return this.isConnected&&this.config&&this._hass?.user?.id&&this._hass?.connection?.connected!==false;}
}
class HouseholdCard extends CardBase {
    static getConfigElement(){
        const editor=document.createElement('alltagshub-card-editor');editor.kind=this.kind;return editor;
    }
    static getStubConfig(){return {limit:5,show_link:true};}
    get kind(){return this.constructor.kind;}
    getCardSize(){return 2+Math.min(this.config?.limit||5,8);}
    getGridOptions(){return {columns:6,min_columns:3,rows:'auto'};}
    reset(){
        ++this.generation;clearTimeout(this.timer);this.root.replaceChildren();
        if(!this.isConnected||!this.config)return;
        this.render({empty:this.ready?this.t('Lädt …','Loading …'):this.t('Keine Verbindung.','Disconnected.')});
        if(this.ready)void this.refresh();
    }
    async refresh(){
        const h=this._hass,config=this.config,kind=this.kind,gen=++this.generation;
        const valid=()=>gen===this.generation&&this.ready;
        try{
            const data=await request(h,kind);
            if(!valid())return;
            const ids=config.calendars.length?config.calendars:data.calendar;
            const calendar=kind==='calendar'&&ids?.length?await readCalendars(h,ids):null;
            if(valid())this.render(cardView(kind,config,data,h,calendar));
        }catch(e){
            if(valid())this.render({empty:['session_required','unauthorized'].includes(e?.code)?
                this.t('Zugriff gesperrt. Öffne Alltagshub mit deinem Konto.','Access restricted. Open Alltagshub with your account.'):
                this.t('Daten nicht verfügbar. Neuer Versuch in einer Minute.','Data unavailable. Retrying in a minute.')});
        }finally{
            if(valid())this.timer=setTimeout(()=>this.refresh(),60000);
        }
    }
    render(view){
        const def=definitions[this.kind],cfg=this.config;
        const card=this.ownerDocument.createElement('ha-card');
        const body=text(card,'section',null,cfg.compact?'compact':'');
        const title=text(body,'h2');
        const icon=text(title,'ha-icon');icon.icon='mdi:'+def[2];icon.setAttribute('aria-hidden','true');
        text(title,'span',cfg.title.trim()||def[language(this._hass)]);
        const meter=(parent,x,label)=>{
            text(parent,'small',label+' · '+x.done+' / '+x.total);
            const bar=text(parent,'progress');bar.max=Math.max(1,x.total);bar.value=x.done;bar.setAttribute('aria-label',label);
        };
        if(view.total)meter(body,view.total,this.t('Diese Woche','This week'));
        if(view.notice)text(body,'p',view.notice).setAttribute('role','status');
        if(view.rows?.length){
            const list=text(body,'ul');
            for(const x of view.rows){
                const item=text(list,'li');
                if(x.progress)meter(item,x.progress,x.name);
                else {text(item,'span',x.name);if(x.info)text(item,'small',x.info);}
            }
        }else if(!view.total)text(body,'p',view.empty).setAttribute('role','status');
        if(view.more)text(body,'small','+ '+view.more+' '+this.t('weitere','more'));
        if(cfg.show_link)text(body,'a',this.t('In Alltagshub öffnen','Open in Alltagshub')).href='/haushalt_planer?alltagshub_view='+def[3];
        this.root.replaceChildren(card);
    }
}
class CardEditor extends CardBase {
    reset(){
        const gen=++this.generation;
        this.root.replaceChildren();
        if(!this.isConnected||!this.config)return;
        const kind=this.kind,c=this.config;
        const t=(de,en)=>this.t(de,en),label=(name)=>text(this.root,'label',name);
        const field=(key,name,type)=>{
            const wrap=label(name),input=text(wrap,'input');
            input.type=type;input.name=key;
            if(type==='checkbox'){
                wrap.className='check';input.checked=c[key];
                input.onchange=()=>this.update(key,input.checked);
            }else{
                input.value=c[key];
                if(type==='number'){input.min='1';input.max='20';input.step='1';}
                else input.maxLength=100;
                input.oninput=()=>{if(input.validity.valid&&(type!=='number'||input.value))this.update(key,type==='number'?Number(input.value):input.value)};
                input.onblur=()=>{input.value=this.config[key]};
            }
            return input;
        };
        const select=(key,name,values)=>{
            const el=text(label(name),'select');el.name=key;
            for(const [id,de,en] of values)text(el,'option',t(de,en)).value=id;
            el.value=this.config[key];el.onchange=()=>this.update(key,el.value);
        };
        field('title',t('Titel','Title'),'text').placeholder=definitions[kind][language(this._hass)];
        if(options[kind])select('filter',t('Anzeigen','Show'),options[kind]);
        if(['tasks','shopping'].includes(kind))field('show_done',t('Erledigte anzeigen','Show completed'),'checkbox');
        field('limit',t('Maximale Einträge (1–20)','Maximum entries (1–20)'),'number');
        field('compact',t('Kompakte Ansicht','Compact layout'),'checkbox');
        field('show_link',t('Link zu Alltagshub','Link to Alltagshub'),'checkbox');
        if(!this.ready)return;
        if(kind==='shopping'){
            request(this._hass,kind).then(data=>{
                if(gen!==this.generation||!this.ready)return;
                const values=[['*','Alle Listen','All lists'],['','Standardliste','Default list'],...(data.lists||[]).map(x=>[x.id,x.name,x.name])];
                if(!values.some(v=>v[0]===c.list_id))values.push([c.list_id,'Nicht verfügbar','Unavailable']);
                select('list_id',t('Einkaufsliste','Shopping list'),values);
            }).catch(()=>{if(gen===this.generation)text(this.root,'p',t('Listen nicht verfügbar.','Lists unavailable.'))});
        }
        if(kind==='calendar'){
            const group=text(this.root,'fieldset');text(group,'legend',t('Kalenderquellen','Calendar sources'));
            text(group,'small',t('Bis zu 20 auswählen. Ohne Auswahl gilt deine Einstellung in Alltagshub.','Select up to 20. Leave empty to use your selection in Alltagshub.'));
            const states=this._hass.states||{};
            const ids=new Set([...c.calendars,...Object.keys(states).filter(k=>/^calendar\.[a-z0-9_]{1,200}$/.test(k))]);
            const boxes=[];
            const limit=()=>{for(const box of boxes)box.disabled=!box.checked&&this.config.calendars.length>=20};
            for(const id of ids){
                const wrap=text(group,'label',states[id]?.attributes?.friendly_name||id,'check');
                const box=text(wrap,'input');box.type='checkbox';box.checked=c.calendars.includes(id);box.value=id;boxes.push(box);
                box.onchange=()=>{this.update('calendars',boxes.filter(b=>b.checked).map(b=>b.value));limit()};
            }
            limit();
        }
    }
    update(key,value){
        this.source={...this.source,[key]:value};
        this.config=cardConfig(this.kind,this.source);
        this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...this.source}},bubbles:true,composed:true}));
    }
}
if(!customElements.get('alltagshub-card-editor'))customElements.define('alltagshub-card-editor',CardEditor);
globalThis.customCards=globalThis.customCards||[];
for(const [kind,def] of Object.entries(definitions)){
    const type=tag(kind);
    if(!customElements.get(type))customElements.define(type,class extends HouseholdCard {static kind=kind;});
    if(!globalThis.customCards.some(x=>x.type===type))globalThis.customCards.push({
        type,name:'Alltagshub · '+def[language()],description:def[0]+' / '+def[1],preview:true
    });
}
