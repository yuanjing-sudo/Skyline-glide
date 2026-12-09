export type LiveWorldSoundEvent='collect'|'jump'|'boost'|'trick'|'pulse'|'crash'|'near-miss'|'thunder';
type Biome='neon-skyrail'|'sunset-coast'|'orbital'|'overgrown'|'arctic'|'volcanic'|'sky-garden'|'undersea'|'desert';

const scales:Record<Biome,number[]> = {
  'neon-skyrail':[0,3,5,7,10,12,15,17],
  'sunset-coast':[0,2,4,7,9,12,14,16],
  orbital:[0,2,5,7,9,12,14,17],
  overgrown:[0,3,5,7,10,12,15,17],
  arctic:[0,2,4,7,9,11,14,16],
  volcanic:[0,1,5,7,8,12,13,17],
  'sky-garden':[0,2,4,7,9,12,14,16],
  undersea:[0,3,5,7,10,12,15,17],
  desert:[0,2,3,7,9,10,14,15],
};

const profiles:Record<Biome,{root:number;wind:number;cutoff:number;drone:number;wave:OscillatorType}> = {
  'neon-skyrail':{root:55,wind:.035,cutoff:780,drone:82,wave:'sawtooth'},
  'sunset-coast':{root:49,wind:.075,cutoff:460,drone:73,wave:'sine'},
  orbital:{root:41,wind:.018,cutoff:1250,drone:61,wave:'triangle'},
  overgrown:{root:46,wind:.065,cutoff:620,drone:69,wave:'sine'},
  arctic:{root:52,wind:.055,cutoff:980,drone:78,wave:'triangle'},
  volcanic:{root:39,wind:.045,cutoff:380,drone:58,wave:'sawtooth'},
  'sky-garden':{root:52,wind:.055,cutoff:840,drone:78,wave:'sine'},
  undersea:{root:43,wind:.07,cutoff:330,drone:64,wave:'sine'},
  desert:{root:46,wind:.085,cutoff:290,drone:69,wave:'triangle'},
};

export class LiveWorldAudio {
  private ctx:AudioContext|null=null;
  private master:GainNode|null=null;
  private ambience:GainNode|null=null;
  private music:GainNode|null=null;
  private windFilter:BiquadFilterNode|null=null;
  private ambiencePanner:PannerNode|null=null;
  private ambienceLfo:OscillatorNode|null=null;
  private ambienceLfoGain:GainNode|null=null;
  private drone:OscillatorNode|null=null;
  private drone2:OscillatorNode|null=null;
  private windSource:AudioBufferSourceNode|null=null;
  private musicTimer:number|null=null;
  private biome:Biome='neon-skyrail';
  private step=0;
  private speed=0;
  private boosting=false;
  private active=false;

  public start(biome:string){
    this.biome=(biome in profiles?biome:'neon-skyrail') as Biome;
    if(this.active){this.setBiome(this.biome);return;}
    const AudioCtx=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if(!AudioCtx)return;
    this.ctx=new AudioCtx();
    const ctx=this.ctx;
    this.master=ctx.createGain();this.master.gain.value=.68;this.master.connect(ctx.destination);
    this.ambience=ctx.createGain();this.ambience.gain.value=.52;\n    this.ambiencePanner=ctx.createPanner();this.ambiencePanner.panningModel='HRTF';this.ambiencePanner.distanceModel='inverse';this.ambiencePanner.refDistance=8;this.ambiencePanner.maxDistance=180;this.ambiencePanner.rolloffFactor=.35;this.ambiencePanner.positionZ.setValueAtTime(-12,ctx.currentTime);this.ambience.connect(this.ambiencePanner);this.ambiencePanner.connect(this.master);
    this.music=ctx.createGain();this.music.gain.value=.58;this.music.connect(this.master);
    const profile=profiles[this.biome];

    // A long, filtered noise bed becomes wind, surf, leaves, ash or distant machinery.
    const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const channel=buffer.getChannelData(0);
    let last=0;
    for(let i=0;i<channel.length;i++){const white=Math.random()*2-1;last=last*.965+white*.035;channel[i]=last*.8+(white-last)*.22;}
    const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true;
    const filter=ctx.createBiquadFilter();filter.type=this.biome==='undersea'?'lowpass':this.biome==='arctic'?'highpass':'bandpass';
    filter.frequency.value=profile.cutoff;filter.Q.value=.55;
    const windGain=ctx.createGain();windGain.gain.value=profile.wind;
    noise.connect(filter);filter.connect(windGain);windGain.connect(this.ambience);noise.start();
    this.windSource=noise;this.windFilter=filter;

    const drone=ctx.createOscillator();const droneGain=ctx.createGain();
    drone.type=profile.wave;drone.frequency.value=profile.drone;droneGain.gain.value=.018;
    drone.connect(droneGain);droneGain.connect(this.ambience);drone.start();this.drone=drone;
    const drone2=ctx.createOscillator();const drone2Gain=ctx.createGain();
    drone2.type='sine';drone2.frequency.value=profile.drone*1.503;drone2Gain.gain.value=.009;
    drone2.connect(drone2Gain);drone2Gain.connect(this.ambience);drone2.start();this.drone2=drone2;

    // Slow filter modulation prevents the environmental bed from sounding static.
    const lfo=ctx.createOscillator();const lfoGain=ctx.createGain();
    lfo.frequency.value=this.biome==='undersea'?.11:.07;lfoGain.gain.value=profile.cutoff*.22;
    lfo.connect(lfoGain);lfoGain.connect(filter.frequency);lfo.start();\n    const panLfo=ctx.createOscillator(),panDepth=ctx.createGain();panLfo.frequency.value=.035;panDepth.gain.value=5;panLfo.connect(panDepth);if(this.ambiencePanner)panDepth.connect(this.ambiencePanner.positionX);panLfo.start();this.ambienceLfo=panLfo;this.ambienceLfoGain=panDepth;
    this.active=true;this.step=0;
    this.scheduleMusic();
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }

  public setBiome(biome:string){
    if(!(biome in profiles))return;
    this.biome=biome as Biome;
    if(!this.active||!this.ctx)return;
    const p=profiles[this.biome];
    if(this.windFilter)this.windFilter.frequency.setTargetAtTime(p.cutoff,this.ctx.currentTime,.5);
    if(this.drone)this.drone.frequency.setTargetAtTime(p.drone,this.ctx.currentTime,.5);
    if(this.drone2)this.drone2.frequency.setTargetAtTime(p.drone*1.503,this.ctx.currentTime,.5);\n    if(this.ambiencePanner){const depth=this.biome==='undersea'?9:this.biome==='space'?3:6;this.ambiencePanner.positionZ.setTargetAtTime(-10-depth,this.ctx.currentTime,.8);}
  }

  public setMotion(speed:number,boosting:boolean){
    this.speed=speed;this.boosting=boosting;
    if(!this.ctx||!this.active)return;
    const now=this.ctx.currentTime;
    const p=profiles[this.biome];
    if(this.drone)this.drone.frequency.setTargetAtTime(p.drone+Math.max(0,speed-60)*.16+(boosting?18:0),now,.16);
    if(this.windFilter)this.windFilter.frequency.setTargetAtTime(p.cutoff+Math.max(0,speed-60)*3+(boosting?520:0),now,.2);
  }

  private note(freq:number,duration:number,volume:number,type:OscillatorType='triangle',destination?:AudioNode){
    if(!this.ctx||!destination)return;
    const ctx=this.ctx,now=ctx.currentTime;
    const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
    osc.type=type;osc.frequency.setValueAtTime(Math.max(24,freq),now);
    filter.type='lowpass';filter.frequency.setValueAtTime(Math.min(9000,freq*7+500),now);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(filter);filter.connect(gain);gain.connect(destination);
    osc.start(now);osc.stop(now+duration+.025);
  }

  private scheduleMusic(){
    if(!this.ctx||!this.music||this.musicTimer!==null)return;
    const tick=()=>{
      if(!this.active||!this.ctx||!this.music){this.musicTimer=null;return;}
      const scale=scales[this.biome],p=profiles[this.biome];
      const step=this.step%32;
      const tempo=Math.max(115,260-Math.max(0,this.speed-70)*1.05-(this.boosting?35:0));
      const root=p.root;
      if(step%4===0)this.note(root*(step%16===8?1.5:1),.42,.026,'sine',this.music);
      if(step%2===0){
        const degree=scale[(Math.floor(step/2)+Math.floor(this.step/32))%scale.length];
        const octave=(step%8===6?2:1);
        const pitch=root*4*Math.pow(2,degree/12)*octave;
        this.note(pitch,.16,.018+((this.boosting ? .006 : 0)),'triangle',this.music);
      }
      if(step%8===4){
        const degree=scale[(Math.floor(step/4)+3)%scale.length];
        this.note(root*2*Math.pow(2,degree/12),.52,.009,'sine',this.music);
      }
      if(step===15||step===31){
        const shimmer=scale[Math.floor(Math.random()*scale.length)];
        this.note(root*8*Math.pow(2,shimmer/12),.22,.007,'sine',this.music);
      }
      this.step++;
      this.musicTimer=window.setTimeout(tick,tempo);
    };
    this.musicTimer=window.setTimeout(tick,120);
  }

  private noiseBurst(duration:number,volume:number,frequency:number){
    if(!this.ctx||!this.master)return;
    const ctx=this.ctx,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
    const source=ctx.createBufferSource();source.buffer=buffer;
    const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.8;
    const gain=ctx.createGain();gain.gain.setValueAtTime(volume,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
    source.connect(filter);filter.connect(gain);gain.connect(this.master);source.start();
  }

  public play(event:LiveWorldSoundEvent){
    const master=this.master;
    if(!this.active||!this.ctx||!master)return;
    const root=profiles[this.biome].root;
    const variation=.88+Math.random()*.25;
    switch(event){
      case 'collect':
        this.note(root*8*variation,.2,.052,'sine',master);
        this.note(root*12*variation,.28,.027,'triangle',master);break;
      case 'jump':
        this.note(105*variation,.19,.052,'sine',master);
        this.note(330*variation,.24,.022,'triangle',master);break;
      case 'boost':
        this.note(95,.42,.065,'sawtooth',master);
        this.note(660*variation,.34,.018,'sine',master);
        this.noiseBurst(.32,.022,1200);break;
      case 'trick':
        [1,1.25,1.5].forEach((v,i)=>this.note(root*7*v*variation,.19,.035,'triangle',master));break;
      case 'pulse':
        this.note(70,.42,.07,'sine',master);
        this.note(880*variation,.32,.025,'sine',master);this.noiseBurst(.22,.018,1900);break;
      case 'near-miss':
        this.note(520*variation,.12,.035,'triangle',master);
        this.note(780*variation,.15,.025,'sine',master);break;
      case 'crash':\n        this.note(82,.48,.09,'sawtooth',master);\n        this.note(46,.62,.065,'sine',master);this.noiseBurst(.38,.045,240);break;\n      case 'thunder':\n        this.note(38+Math.random()*12,1.45,.085,'sine',master);\n        this.note(54,1.05,.045,'triangle',master);this.noiseBurst(1.25,.075,105);break;
    }
  }

  public stop(){
    if(!this.active)return;
    this.active=false;
    if(this.musicTimer!==null)window.clearTimeout(this.musicTimer);
    this.musicTimer=null;
    try{this.windSource?.stop();this.drone?.stop();this.drone2?.stop();this.ambienceLfo?.stop();}catch{}
    this.windSource=null;this.drone=null;this.drone2=null;this.ambienceLfo=null;this.ambienceLfoGain=null;this.ambiencePanner=null;
    this.master?.gain.setTargetAtTime(.0001,this.ctx?.currentTime??0,.08);
    this.ctx?.close().catch(()=>{});
    this.ctx=null;this.master=null;this.ambience=null;this.music=null;this.windFilter=null;
  }

  public dispose(){this.stop();}
}
