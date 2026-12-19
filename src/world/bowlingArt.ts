import { Color,Float32BufferAttribute,Group,LatheGeometry,Mesh,MeshPhongMaterial,SphereGeometry,Vector2 } from 'three'
import { joinery } from './desks.ts'

export function bowlingArt(){
  const lane=new Group(),ball=new Group(),pin=new Group()
  const oak=joinery()
  const maple=[0xebb773,0xdca066,0xe9b175,0xf0bd7f,0xdfa865]
  for(let i=0;i<16;i++){
    const x=(i-7.5)*.15
    for(let j=0;j<4;j++)oak.box(x,.025,-3.3625+j*1.355,.15,.11,1.355,maple[(i*3+j*7)%5]!)
  }
  oak.box(0,.081,.83,2.4,.004,.037,0x583229)
  for(let i=-3;i<=3;i++){
    const mark=new Mesh(new LatheGeometry([new Vector2(.038,0),new Vector2(0,.085)],3),
      new MeshPhongMaterial({color:0x683f32}))
    mark.position.set(i*.246,.082,-.32+Math.abs(i)*.12)
    mark.rotation.x=-Math.PI/2
    mark.scale.z=.04
    lane.add(mark)
  }
  oak.box(0,.32,-4.165,3.2,.64,.41,0x142430,.06)
  oak.box(0,.56,-3.95,3.12,.047,.022,0xffb245)
  for(const side of [-1,1]){
    oak.box(side*1.34,.002,-1.36,.28,.03,5.48,0x1c3640)
    oak.box(side*1.54,.078,-1.36,.12,.156,5.48,0x224452,.036)
    oak.box(side*1.54,.16,-1.36,.052,.012,5.41,0xffb54c)
    const x=side*3.55
    for(const sign of [-1,1])oak.box(x+sign*.86,.54,-2.95,.14,1.08,.92,0x24424a,.04)
    for(const y of [.19,.74]){
      oak.box(x,y,-2.95,1.82,.11,.78,0xb97443,.035)
      oak.box(x,y+.09,-2.586,1.82,.08,.055,0xffba60,.02)
      for(let i=-1;i<=1;i++){
        const color=[0x167577,0xe56a4c,0xe2aa50,0xa75565][i+(y>.5?2:1)]!
        const spare=new Mesh(new SphereGeometry(.226,16,12),new MeshPhongMaterial({color,shininess:62}))
        spare.position.set(x+i*.52,y+.28,-2.95)
        lane.add(spare)
      }
    }
  }
  lane.add(oak.finish())
  const white=new Color(0xfff6dc),red=new Color(0xe43c34)
  const profile=[[0,0],[.055,0],[.08,.03],[.114,.136],[.108,.19],[.065,.286],[.045,.34],[.044,.365],
    [.042,.388],[.044,.41],[.055,.445],[.068,.482],[.063,.515],[.04,.548],[0,.56]] as const
  const shape=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),16)
  // Color the two bands in the same draw call.
  const v=shape.attributes.position!
  const colors=[]
  for(let i=0;i<v.count;i++){
    const y=v.getY(i)
    colors.push(...(y>.33 && y<.37 || y>.4 && y<.45 ? red : white).toArray())
  }
  const body=new Mesh(shape,new MeshPhongMaterial({vertexColors:true,shininess:50}))
  shape.setAttribute('color',new Float32BufferAttribute(colors,3))
  pin.add(body)
  const shell=new Mesh(new SphereGeometry(.155,24,16),new MeshPhongMaterial({color:0x057d84,shininess:75}))
  ball.add(shell)
  for(const [x,z] of [[-.034,.015],[.034,.015],[0,-.056]] as const){
    const hole=new Mesh(new SphereGeometry(.018,10,8),new MeshPhongMaterial({color:0x092134}))
    hole.position.set(x,Math.sqrt(.144**2-x*x-z*z),z)
    ball.add(hole)
  }
  return {lane,pin,ball}
}
