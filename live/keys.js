// The four keys in 3D. Blender has worked out how much light reaches each spot, in colour, with all keys up and with each key
// at five depths (scene/live.py). Here the keys move, that light goes along with them, and what shines is worked out live.
import * as T from './three.js';

// The colours of scene/layout.py, and the light edges of scene/scene.py: a second colour, and how much of it.
const CAPS=[
  {code:'KeyC',at:[-1,1],cap:[203,203,204],ink:[92,91,97]},
  {code:'KeyV',at:[1,1],cap:[203,203,204],ink:[92,91,97]},
  {code:'AltLeft',at:[-1,-1],cap:[139,136,143],ink:[226,225,228]},
  {code:'Space',at:[1,-1],cap:[240,157,24],ink:[240,157,24],edge:[255,208,96],much:.6,shine:[1,.5,.2]},
];
const CASE={cap:[158,156,161],ink:[158,156,161],edge:[255,255,255],much:.9,rough:.24};
const STEP=5.21/2,DEEP=1.5,STEPS=5,STRONG=1.6,LAMP=[-.488,.573,.658];
const colour=([r,g,b])=>new T.Color().setRGB(r/255,g/255,b/255,'srgb');
const file=name=>new URL(name,import.meta.url);

async function picture(name){
  const image=new Image();
  image.src=file(name);
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ink=canvas.getContext('2d',{willReadFrequently:true});
  ink.drawImage(image,0,0);
  return ink.getImageData(0,0,canvas.width,canvas.height);
}
// The sheet of light has a row for each part and a square for each state. On the graphics chip each square is a layer.
function layers({data,width,height}){
  const size=height/5,across=width/size,out=new Uint8Array(width*height*4);
  for(let row=0;row<5;row++)for(let n=0;n<across;n++)for(let y=0;y<size;y++){
    const from=((row*size+y)*width+n*size)*4;
    out.set(data.subarray(from,from+size*4),((row*across+n)*size+y)*size*4);
  }
  const light=new T.DataArrayTexture(out,size,size,5*across);
  light.format=T.RGBAFormat;
  light.minFilter=T.LinearMipmapLinearFilter;light.magFilter=T.LinearFilter;
  light.generateMipmaps=true;light.needsUpdate=true;
  return light;
}
async function shapes(){
  const answer=await fetch(file('shapes.bin'));
  if(!answer.ok)throw new Error('shapes');
  const bytes=await answer.arrayBuffer();
  let at=0;
  const take=(Kind,n)=>{const part=new Kind(bytes,at,n);at+=part.byteLength;return part};
  return [0,1].map(()=>{
    const [points,corners]=take(Uint32Array,2),shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.BufferAttribute(take(Float32Array,points*3),3));
    shape.setAttribute('normal',new T.BufferAttribute(take(Float32Array,points*3),3));
    shape.setAttribute('place',new T.BufferAttribute(take(Float32Array,points*2),2));
    shape.setIndex(new T.BufferAttribute(take(Uint16Array,corners),1));
    at+=at%4;
    return shape;
  });
}
// What the plastic mirrors: the same room as in Blender, with its big lamp, a weak one across from it, and the table.
function room(renderer){
  const scene=new T.Scene(),ball=new T.SphereGeometry(50,64,32);
  const glow=(shape,v,side)=>{const m=new T.Mesh(shape,new T.MeshBasicMaterial({color:new T.Color(...v),side}));m.material.toneMapped=false;scene.add(m);return m};
  glow(ball,[.1,.1,.1],T.BackSide);
  const disc=(to,far,radius,v)=>{const m=glow(new T.CircleGeometry(radius,96),v,T.DoubleSide);m.position.set(...to).normalize().multiplyScalar(far);m.lookAt(0,0,0)};
  disc(LAMP,37.6,10.4,[19.7,19.4,19.1]);
  disc([60,-40,60],37.5,12,[.96,.98,1.01]);
  const table=glow(new T.CircleGeometry(48,64),[.52,.525,.52],T.DoubleSide);table.position.z=-3;
  const maker=new T.PMREMGenerator(renderer),env=maker.fromScene(scene,0,.1,100).texture;
  maker.dispose();
  return env;
}

const HEAD=`
precision highp sampler2DArray;
uniform sampler2DArray light;
uniform sampler2D letters;
uniform float row,letter,much,down[4];
uniform vec3 inkColour,edgeColour;
varying vec2 vPlace;varying vec3 vSpot,vOut;
vec3 state(float n){vec3 v=texture(light,vec3(vPlace,row*21.+n)).rgb;return v*v*${STRONG};}
// The light with all keys up, and what each key that is down adds to it or takes from it.
vec3 reaching(){
  vec3 rest=state(0.),sum=rest;
  for(int k=0;k<4;k++)if(down[k]>0.){
    float s=down[k]*${STEPS}.,a=min(floor(s),${STEPS-1}.),base=float(k)*${STEPS}.;
    sum+=mix(a<.5?rest:state(base+a),state(base+a+1.),s-a)-rest;
  }
  return max(sum,vec3(0.));
}
float lot(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rough3(vec3 x){
  vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(lot(i),lot(i+vec3(1,0,0)),f.x),mix(lot(i+vec3(0,1,0)),lot(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(lot(i+vec3(0,0,1)),lot(i+vec3(1,0,1)),f.x),mix(lot(i+vec3(0,1,1)),lot(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float grain(vec3 p){return rough3(p*14.)+.5*rough3(p*28.)+.25*rough3(p*56.);}
`;
// The fine texture of the plastic, the lighter edges on the side of the lamp, and the lettering.
const SURFACE=`
vec3 out_=normalize(vOut);
{
  float fine=max(length(dFdx(vSpot)),length(dFdy(vSpot)))*14.,strength=GRAIN*(1.-smoothstep(.25,1.,fine));
  if(strength>0.){
    vec3 e=vec3(.012,0.,0.);float g=grain(vSpot);
    vec3 slope=vec3(grain(vSpot+e.xyy)-g,grain(vSpot+e.yxy)-g,grain(vSpot+e.yyx)-g)/e.x;
    out_=normalize(out_-strength*(slope-dot(slope,out_)*out_));
  }
  normal=normalize((viewMatrix*vec4(out_,0.)).xyz);
}
diffuseColor.rgb=mix(diffuseColor.rgb,edgeColour,much*smoothstep(.7,.99,dot(out_,vec3(${LAMP}))));
if(letter>=0.){
  vec2 q=vSpot.xy/2.6+.5;
  if(all(greaterThan(q,vec2(.01)))&&all(lessThan(q,vec2(.99)))){
    vec2 l=vec2((q.x+letter)/3.,q.y);
    float d=(texture2D(letters,l).r-.5)*64./640.*2.6,w=max(length(vec2(dFdx(vSpot.x),dFdy(vSpot.y))),length(vec2(dFdy(vSpot.x),dFdx(vSpot.y))))*.7;
    float ink=smoothstep(-w,w,d);
    diffuseColor.rgb=mix(diffuseColor.rgb,inkColour,ink);roughnessFactor=mix(roughnessFactor,.6,ink);
  }
}
`;
// Where less light arrives, there is less to mirror too, and in the same colour: dark between the keys, warm beside the amber one.
const LIGHT=`
vec3 arrives=reaching();
irradiance+=PI*arrives;
vec3 open_=vec3(.07+1.4*max(dot(out_,vec3(${LAMP})),0.)+.06*max(out_.z,0.));
vec3 mirrored=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*clamp(arrives/open_,0.,1.);
#ifdef AMONG
// A key that mirrors what is beside it sees itself and the other keys there, not the room.
vec3 ways=reflect(-normalize((vec4(geometryViewDir,0.)*viewMatrix).xyz),out_);
mirrored=mix(diffuseColor.rgb*arrives*.8,mirrored,smoothstep(-.15,.55,ways.z));
#endif
radiance+=mirrored;
`;
function plastic(look,row,letter,shared){
  const {cap,ink,edge=cap,much=0,rough=.27,shine}=look;
  const m=new T.MeshPhysicalMaterial({color:colour(cap),roughness:rough,envMap:shared.env});
  if(shine){m.ior=1.79;m.specularColor=new T.Color(...shine)}
  m.defines.GRAIN=row<4?'.0014':'.0005';
  if(row<4)m.defines.AMONG='';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared.uniforms,{row:{value:row},letter:{value:letter},much:{value:much},inkColour:{value:colour(ink)},edgeColour:{value:colour(edge)}});
    s.vertexShader='attribute vec2 place;varying vec2 vPlace;varying vec3 vSpot,vOut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPlace=place;vSpot=position;vOut=normal;');
    s.fragmentShader=HEAD+s.fragmentShader.replace('#include <normal_fragment_maps>',SURFACE).replace('#include <lights_fragment_maps>',LIGHT);
  };
  m.customProgramCacheKey=()=>row<4?'key':'case';
  m.dithering=true;
  return m;
}

export async function make(canvas){
  const [sheet,sdf,ground,[cap,shell]]=await Promise.all([picture('light.webp'),picture('letters.png'),picture('ground.webp'),shapes()]);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.NoToneMapping;
  const flat=picture=>{const t=new T.DataTexture(new Uint8Array(picture.data.buffer),picture.width,picture.height);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};
  const down=[0,0,0,0],shared={env:room(renderer),uniforms:{light:{value:layers(sheet)},letters:{value:flat(sdf)},down:{value:down}}};
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(22,1,1,400);
  camera.up.set(0,0,1);
  const keys=CAPS.map((look,n)=>{
    const key=new T.Mesh(cap,plastic(look,n,n<3?n:-1,shared));
    key.position.set(look.at[0]*STEP,look.at[1]*STEP,0);
    key.userData.code=look.code;
    scene.add(key);
    return key;
  });
  scene.add(new T.Mesh(shell,plastic(CASE,4,-1,shared)));
  const well=new T.Mesh(new T.PlaneGeometry(10.8,10.8),new T.MeshBasicMaterial({color:0x050505}));
  well.position.z=-2.5;scene.add(well);
  // The shadow on the ground. The ground itself is that of the page.
  const shadow=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{seen:{value:flat(ground)}},
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D seen;varying vec2 p;
      void main(){vec2 e=min(p,1.-p);float a=max(1.-texture2D(seen,p).r-.02,0.)*smoothstep(0.,.12,min(e.x,e.y));
      a+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(.05,.05,.07,a*.62);}`}));
  shadow.position.z=-2.59;scene.add(shadow);

  const ray=new T.Raycaster(),point=new T.Vector2(),top=new T.Plane(new T.Vector3(0,0,1),-1),spot=new T.Vector3();
  const through=(x,y)=>{point.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(point,camera)};
  return {
    camera,
    codes:CAPS.map(({code})=>code),
    // How far down a key is: 0 at rest, 1 all the way.
    press(n,at){down[n]=at;keys[n].position.z=-DEEP*at},
    // Which key is at this spot of the screen, or -1.
    find(x,y){
      through(x,y);
      const hit=ray.intersectObjects(scene.children.slice(0,5),false)[0];
      return hit?keys.indexOf(hit.object):-1;
    },
    // The place on the keys, level with their tops, that is seen at this spot of the screen.
    under(x,y){through(x,y);return ray.ray.intersectPlane(top,spot)?[spot.x,spot.y]:[0,0]},
    size(){
      renderer.setPixelRatio(Math.min(devicePixelRatio,3));
      renderer.setSize(innerWidth,innerHeight,false);
      camera.aspect=innerWidth/innerHeight;
      camera.updateProjectionMatrix();
    },
    draw(){renderer.render(scene,camera)}
  };
}
