use bevy::prelude::*;
use bevy::input::mouse::AccumulatedMouseMotion;
use std::fs;
mod street;

fn main(){
    App::new().add_plugins(DefaultPlugins.set(WindowPlugin{
        primary_window:Some(Window{title:"NEIL   /   SIGNAL GROVE   +   AFTER DARK     |     RAINLINE".into(),..default()}),..default()
    })).insert_resource(ClearColor(Color::srgb(0.105,0.045,0.21)))
    .insert_resource(Run::load())
    .add_systems(Startup,street::build)
    .add_systems(Update,(control,animate,music).chain()).run();
}
#[derive(Component)] struct Readout;
#[derive(Component)] struct Score;
#[derive(Component)] enum Motion{
    Body(usize,Vec3,f32), Rain(Vec3), Train(Vec3), Learned(usize), Power, Orbit(Vec3,f32)
}
const SPOTS:[(f32,f32);4]=[(-4.,6.),(4.,0.),(-4.,-6.),(0.,-10.)];
const WORDS:[&str;3]=["GO","WAIT","GO"];
const SAVE:&str="line-01.save";
#[derive(Resource)]
struct Run{
    pos:Vec3, yaw:f32, pitch:f32, face:f32, step:f32, walking:bool,
    seen:u8, active:bool, muted:bool, playing:u8, clock:f32, launch:f32,
    note:String, until:f32, writes:bool,
}
impl Run{
    fn load()->Self{
        let raw=fs::read_to_string(SAVE).unwrap_or_default();
        let seen=raw.trim().parse::<u8>().unwrap_or(0)&7;
        Self{pos:Vec3::new(0.,0.,8.9),yaw:0.,pitch:0.19,face:0.,step:0.,walking:false,
             seen,active:raw.trim()=="15",muted:false,playing:0,clock:0.,launch:0.,note:String::new(),until:0.,writes:true}
    }
    fn votes(&self)->(u8,u8){
        let mut go=0;
        let mut wait=0;
        for (i,w) in WORDS.iter().enumerate(){
            if self.seen&(1<<i)!=0 { if *w=="GO"{go+=1}else{wait+=1} }
        }
        (go,wait)
    }
    fn persist(&mut self){
        self.writes=fs::write(SAVE,(self.seen+if self.active{8}else{0}).to_string()).is_ok();
    }
    fn say(&mut self,s:String){self.note=s;self.until=self.clock+4.8;}
}
fn person(n:usize,t:f32)->(Vec3,f32){
    let a=t*0.52+n as f32*2.1;
    let x=if n==1{-2.2}else{2.2};
    (Vec3::new(x,0.,a.sin()*7.5),if a.cos()>0.{std::f32::consts::PI}else{0.})
}
fn stick(v:Vec2)->Vec2{if v.length()<0.18{Vec2::ZERO}else{v}}
fn control(
    time:Res<Time>, keys:Res<ButtonInput<KeyCode>>, buttons:Res<ButtonInput<MouseButton>>,
    mouse:Res<AccumulatedMouseMotion>, pads:Query<&Gamepad>,mut r:ResMut<Run>,
    mut camera:Query<&mut Transform,With<Camera3d>>,mut labels:Query<&mut Text,With<Readout>>,
){
    let dt=time.delta_secs().min(0.06);
    r.clock+=dt;
    let t=r.clock;
    let axis=|p,n| (keys.pressed(p) as i32-keys.pressed(n) as i32) as f32;
    let mut mv=Vec2::new(axis(KeyCode::KeyD,KeyCode::KeyA),axis(KeyCode::KeyW,KeyCode::KeyS));
    let mut look=Vec2::new(axis(KeyCode::ArrowRight,KeyCode::ArrowLeft),axis(KeyCode::ArrowDown,KeyCode::ArrowUp))*dt*2.3;
    if buttons.pressed(MouseButton::Right){look+=mouse.delta*0.005;}
    let mut use_it=keys.just_pressed(KeyCode::KeyE);
    let mut run=keys.pressed(KeyCode::ShiftLeft);
    for pad in &pads{
        mv+=stick(pad.left_stick());
        let aim=stick(pad.right_stick());
        look+=Vec2::new(aim.x,-aim.y)*dt*2.6;
        use_it|=pad.just_pressed(GamepadButton::South);
        run|=pad.pressed(GamepadButton::East);
    }
    if keys.just_pressed(KeyCode::KeyM){r.muted=!r.muted;}
    r.yaw-=look.x;
    r.pitch=(r.pitch+look.y).clamp(-0.18,0.96);
    let rot=Quat::from_rotation_y(r.yaw);
    let dir=rot*Vec3::new(mv.x,0.,-mv.y).clamp_length_max(1.);
    let stride=if run{6.2}else{3.6};
    let mut next=r.pos+dir*dt*stride;
    next.x=next.x.clamp(-5.3,5.3);
    next.z=next.z.clamp(-10.9,11.8);
    let mut nearest=99.;
    let mut index=0;
    for (i,&(x,z)) in SPOTS.iter().enumerate(){
        let center=Vec3::new(x,0.,z);
        let offset=next-center;
        if offset.length()<0.88 {next=center+offset.normalize_or_zero()*0.88;}
        let d=next.distance(center);
        if d<nearest{nearest=d; index=i;}
    }
    let dist=next.distance(r.pos);
    r.walking=dist>0.0001;
    if r.walking{r.face=(-dir.x).atan2(-dir.z);r.step+=dist*3.4;}
    r.pos=next;
    let focus=r.pos+Vec3::Y*1.27;
    let view=rot*Vec3::new(0.,r.pitch.sin(),r.pitch.cos());
    let mut zoom:f32=5.3;
    for (a,v,limit) in [(focus.x,view.x,6.48),(focus.z,view.z,13.0)]{
        if v.abs()>0.001{zoom=zoom.min((limit-a*v.signum())/v.abs());}
    }
    for (x,z) in SPOTS{
        let d=Vec3::new(x,0.,z)-r.pos;
        let along=d.dot(view);
        if along>0. && (d-view*along).length()<0.83{zoom=zoom.min((along-0.85).max(1.0));}
    }
    for mut c in &mut camera{*c=Transform::from_translation(focus+view*zoom).looking_at(focus,Vec3::Y);}
    let (go,wait)=r.votes();
    let mut hint=String::new();
    let npc=(1..=2).find(|&n| person(n,t).0.distance(r.pos)<1.8);
    if nearest<2.35{
        if index<3{
            let w=WORDS[index];
            hint=format!("{}   /   E or A   +   Read   GREEN  {}",["01  TEA HOUSE","02  REPAIR","03  RADIO"][index],w);
            if use_it{
                let bit=1<<index;
                let known=r.seen&bit!=0;
                r.seen|=bit;
                r.persist();
                r.say(if known{"Already saved. Reading the same sign twice won't give it two votes.".into()}
                else{format!("GREEN  {}     /     {} wrote this pair. {} gets one vote.",w,["Ira","Sol","Mika"][index],w)});
            }
        }else{
            hint="LINE 01   /   E or A   +   Ask the model what comes after GREEN".into();
            if use_it{
                if r.active{r.say("GO won 2 to 1. A common answer can still be wrong. Check the real signal.".into());}
                else if go==wait{r.say(if go==0{"No examples yet. Find the three street signs.".into()}else{"One vote each. A tie gives us no winner. Find the last sign.".into()});}
                else if r.seen!=7{r.say(format!("{} leads so far. The train needs all three reports.",if go>wait{"GO"}else{"WAIT"}));}
                else if go>wait{r.active=true;r.launch=t;r.persist();r.say("GREEN  GO  /  Two votes beat one. You used the counts to predict a word. Look up!".into());}
            }
        }
    }else if let Some(n)=npc{
        hint=if n==1{"IRA  /  E or A   +   Talk"}else{"SOL  /  E or A   +   Talk"}.into();
        if use_it{r.say(if n==1{"IRA   /   I wrote GREEN GO. Find my turquoise sign near the tea shop."}else{"SOL   /   My train had a broken door. That's why my note said GREEN WAIT."}.into());}
    }
    if hint.is_empty(){
        let goal=(0usize..3).find(|&i|r.seen&(1<<i)==0).unwrap_or(3);
        let (x,z)=SPOTS[goal];
        let d=rot.inverse()*(Vec3::new(x,0.,z)-r.pos);
        let way=if d.x.abs()>d.z.abs(){if d.x>0.{"right"}else{"left"}}else if d.z>0.{"behind"}else{"ahead"};
        hint=if r.active{"Line 01 is running. Walk beside the train or talk to the couriers.".into()}
        else{format!("{}    /    {}   {:.0} m    /    {}",["TEA","FIX","FM","LINE 01"][goal],way,d.length(),if goal==3{"Try your prediction"}else{"Find a word pair"})};
    }
    let msg=if t<r.until{&r.note}else{&hint};
    let content=format!("  NEIL    /    RAINLINE     +     {} / 3     GREEN  >   GO {}     WAIT {}     {}  \n  {}  \n  WASD  walk    Shift  run    Right drag  look    E  use    M  music    |    Pad   L / R sticks   A  use   B  run  ",
        r.seen.count_ones(),go,wait,if !r.writes{"SAVE FAILED"}else if r.active{"ONLINE"}else{"OFFLINE"},msg);
    for mut label in &mut labels{if label.0!=content{label.0=content.clone();}}
}
fn music(mut commands:Commands,server:Res<AssetServer>,mut r:ResMut<Run>,old:Query<Entity,With<Score>>){
    let track=if r.muted{0}else if r.active{2}else{1};
    if r.playing==track{return;}
    for e in &old{commands.entity(e).despawn();}
    if track!=0 && std::path::Path::new(if track==1{"assets/reception.ogg"}else{"assets/change.ogg"}).is_file(){
        commands.spawn((Score,AudioPlayer::new(server.load(if track==1{"reception.ogg"}else{"change.ogg"})),PlaybackSettings::LOOP));
    }
    r.playing=track;
}
fn animate(r:Res<Run>,mut objects:Query<(&Motion,&mut Transform)>){
    let t=r.clock;
    for (motion,mut tr) in &mut objects{
        match *motion{
            Motion::Body(n,offset,limb)=>{
                let (pos,angle,phase)=if n==0{(r.pos,r.face,if r.walking{r.step.sin()}else{0.})}else{
                    let (p,a)=person(n,t);(p,a,(t*8.).sin())
                };
                let rot=Quat::from_rotation_y(angle);
                tr.translation=pos+rot*(offset+Vec3::Z*phase*limb)+Vec3::Y*(phase.abs()*0.055);
                tr.rotation=rot;
            },
            Motion::Rain(p)=>tr.translation=Vec3::new(p.x,(p.y-t*10.).rem_euclid(12.),p.z),
            Motion::Train(p)=>tr.translation=p+Vec3::X*if r.active{((t-r.launch)*5.+26.).rem_euclid(52.)-26.}else{0.},
            Motion::Learned(i)=>tr.scale.x=if r.seen&(1<<i)!=0{0.85}else{0.001},
            Motion::Power=>tr.scale.y=if r.active{0.09}else{0.0001},
            Motion::Orbit(p,a)=>tr.translation=p+Vec3::new((a+t).cos(),(a*3.+t*1.7).sin()*0.4,(a+t).sin())*0.8,
        }
    }
}
