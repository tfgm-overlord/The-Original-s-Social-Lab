use super::*;
const COLORS:[u32;20]=[0x090e25,0x241d46,0x443564,0x614981,0x53ffec,0xff439f,0xffbd63,0xc49aff,0xeefcff,0x235269,0x171939,0x32516a,0x8d56c7,0x141430,0x321f50,0x235675,0xff7555,0x49325a,0x66ffa1,0x182a42];
fn rgb(v:u32)->Color{Color::srgb_u8((v>>16) as u8,(v>>8) as u8,v as u8)}
struct Blocks<'a,'w,'s>{cmd:&'a mut Commands<'w,'s>,cube:Handle<Mesh>,mat:Vec<Handle<StandardMaterial>>}
impl Blocks<'_,'_,'_>{
    fn block(&mut self,p:Vec3,size:Vec3,k:usize,m:Option<Motion>){
        let mut e=self.cmd.spawn((Mesh3d(self.cube.clone()),MeshMaterial3d(self.mat[k].clone()),Transform::from_translation(p).with_scale(size)));
        if let Some(m)=m{e.insert(m);}
    }
    fn b(&mut self,x:f32,y:f32,z:f32,w:f32,h:f32,d:f32,k:usize){self.block(Vec3::new(x,y,z),Vec3::new(w,h,d),k,None);}
    fn sign(&mut self,word:&str,x:f32,y:f32,z:f32,s:f32,k:usize){
        let width=word.len() as f32*4.*s;
        self.b(x,y,z,width+s,6.5*s,0.15,0);
        self.b(x,y-3.3*s,z,width+s,0.04,0.2,k);
        for (i,l) in word.chars().enumerate(){
            let rows=match l{
                'T'=>[7,2,2,2,2],'E'=>[7,4,6,4,7],'A'=>[2,5,7,5,5],
                'F'=>[7,4,6,4,4],'I'=>[7,2,2,2,7],'X'=>[5,5,2,5,5],
                'M'=>[5,7,7,5,5],'0'=>[7,5,5,5,7],'1'=>[2,6,2,2,7],
                'N'=>[5,7,7,7,5],'L'=>[4,4,4,4,7],'R'=>[6,5,6,5,5],
                'G'=>[7,4,5,5,7],'O'=>[2,5,5,5,2],'V'=>[5,5,5,5,2],_=>[0;5]};
            for (j,bits) in rows.iter().enumerate(){for col in 0..3{
                if *bits&(4>>col)!=0{self.b(x-width*0.5+(i as f32*4.+col as f32+1.)*s,y+(2.-j as f32)*s,z+0.09,s*0.93,s*0.93,0.05,k);}
            }}
        }
    }
    fn courier(&mut self,n:usize,k:usize){
        let mut part=|x,y,z,w,h,d,c,limb|{
            let p=Vec3::new(x,y,z);
            self.block(p,Vec3::new(w,h,d),c,Some(Motion::Body(n,p,limb)));
        };
        part(0.,0.79,0.,0.52,0.62,0.34,1,0.);
        part(0.,0.56,0.,0.61,0.16,0.4,k,0.);
        part(0.,1.31,0.,0.57,0.51,0.52,10,0.);
        part(0.,1.5,0.,0.63,0.24,0.57,2,0.);
        part(0.,1.64,0.02,0.45,0.09,0.41,3,0.);
        part(0.,1.31,-0.27,0.49,0.15,0.05,k,0.);
        part(0.,1.07,0.,0.65,0.14,0.53,k,0.);
        part(0.,0.81,0.23,0.41,0.42,0.19,0,0.);
        part(0.,0.82,0.34,0.26,0.24,0.03,11,0.);
        part(0.,0.82,0.36,0.14,0.09,0.02,k,0.);
        for s in [-1.,1.]{
            part(s*0.14,0.34,0.,0.19,0.39,0.23,0,s*0.13);
            part(s*0.14,0.13,-0.05,0.22,0.2,0.36,9,s*0.21);
            part(s*0.14,0.053,-0.05,0.23,0.055,0.37,k,s*0.21);
            part(s*0.345,0.85,0.,0.17,0.36,0.32,2,-s*0.1);
            part(s*0.345,0.67,0.,0.175,0.12,0.31,k,-s*0.14);
            part(s*0.345,0.54,0.,0.17,0.16,0.26,0,-s*0.18);
            part(s*0.31,1.33,0.,0.12,0.24,0.22,k,0.);
            part(s*0.185,1.69,0.,0.105,0.21,0.15,2,0.);
        }
    }
}
pub(super) fn build(mut cmd:Commands,mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>){
    let cube=meshes.add(Cuboid::new(1.,1.,1.));
    let mat=COLORS.iter().enumerate().map(|(i,&v)|materials.add(StandardMaterial{
        base_color:rgb(v),unlit:matches!(i,4..=8|16|18),perceptual_roughness:0.38,..default()
    })).collect();
    let mut a=Blocks{cmd:&mut cmd,cube,mat};
    a.b(0.,-0.17,0.,15.,0.28,29.,0);
    for x in -6i32..=6{for z in -13i32..=13{
        let k=if x.abs()>2{if (x+z)%4==0{2}else{1}}else if (x*z+z)%3==0{19}else{10};
        a.b(x as f32,-0.04,z as f32,0.981,0.08,0.98,k);
    }}
    for side in [-1.,1.]{
        a.b(side*2.65,0.014,0.,0.045,0.025,27.,4);
        for j in -6..=6{
            let z=j as f32*2.;
            a.b(side*2.45,0.02,z,0.11,0.02,0.84,6);
            a.block(Vec3::new(side*1.75,0.016,z),Vec3::new(0.14,0.01,1.18),18,Some(Motion::Power));
        }
        for j in 0..5{
            let z=-10.+j as f32*5.;
            let k=if (side>0.)==(j%2==0){5}else{4};
            let h=8.+((j*7+3)%9) as f32;
            a.b(side*8.7,h*0.5,z,4.,h,4.9,if j%2==0{1}else{14});
            a.b(side*6.7,1.6,z,0.17,2.8,4.1,0);
            a.b(side*6.51,2.,z,0.16,1.5,3.64,9);
            for m in -2..=2{a.b(side*6.39,1.88,z+m as f32*0.8,0.15,2.4,0.09,1);}
            a.b(side*6.23,3.26,z,1.2,0.24,4.9,3);
            a.b(side*5.61,3.23,z,0.09,0.095,4.87,k);
            for row in 0..4{for m in 0..4{
                let c=if (j+m*3+row*2)%5==0{k}else{11};
                a.b(side*6.64,4.3+row as f32*1.18,z-1.65+m as f32*1.1,0.15,0.6,0.76,c);
            }}
            for m in [-1.,1.]{
                a.b(side*5.81,2.99,z+m*1.93,0.035,0.61,0.035,0);
                a.b(side*5.81,2.55,z+m*1.93,0.24,0.39,0.24,6);
                a.b(side*5.81,2.32,z+m*1.93,0.16,0.08,0.16,16);
            }
            for l in 0..6{
                a.b(side*(3.2+(l*11%6) as f32*0.42),0.012,z-1.4+l as f32*0.5,0.46,0.01,0.04,if l==3{k}else{15});
            }
        }
        for i in -7i32..=7{
            let x=i as f32*3.35;
            let h=4.+((i*37+321)%13) as f32;
            let z=side*(19.+(i%3) as f32);
            a.b(x,h*0.5,z,3.2,h,3.,13);
            a.b(x,h+0.5,z,1.9,1.,1.9,10);
            a.b(x,h+1.9,z,0.07,2.,0.07,7);
            for j in 0..6{a.b(x,h-0.7-j as f32*0.95,z-side*1.52,2.3,0.13,0.05,if j%4==0{7}else{9});}
        }
        a.b(0.,0.5,side*13.3,14.,1.,0.31,1);
        a.b(0.,1.03,side*13.3,14.,0.06,0.36,5);
    }
    for i in -8i32..=8{
        let w=(81.-(i*i) as f32).sqrt()*0.86;
        a.b(0.,9.3+i as f32*0.43,-15.1,w,0.4,0.12,if i>2{6}else if i> -3{16}else{5});
    }
    for side in [-1.,1.]{
        a.b(side*4.9,2.25,-11.8,0.55,4.5,0.68,2);
        a.b(side*4.9,2.25,-11.42,0.07,4.5,0.08,5);
    }
    a.b(0.,4.27,-11.8,17.,0.42,1.9,1);
    a.b(0.,4.16,-10.81,17.,0.07,0.09,7);
    a.sign("LINE 01",0.,3.42,-11.1,0.158,6);
    a.sign("GROVE",0.,2.8,12.9,0.22,5);
    for i in -1..=1{
        let x=i as f32*5.;
        let mut train=|x,y,z,w,h,d,k|{
            let p=Vec3::new(x,y,z);a.block(p,Vec3::new(w,h,d),k,Some(Motion::Train(p)));
        };
        train(x,5.25,-11.8,4.82,1.46,1.5,3);
        train(x,4.84,-11.,4.82,0.12,0.1,5);
        for j in -2..=2{train(x+j as f32*0.89,5.48,-11.,0.7,0.53,0.1,if j==0{6}else{4});}
    }
    for (i,&(x,z)) in SPOTS.iter().enumerate(){
        let k=[4,5,7,6][i];
        a.b(x,0.66,z,1.,1.32,0.79,0);
        a.b(x,1.,z,1.07,0.55,0.82,k);
        a.b(x,1.35,z,1.22,0.15,0.99,2);
        a.b(x,0.24,z,1.12,0.09,0.9,k);
        if i<3{a.block(Vec3::new(x,0.6,z+0.409),Vec3::new(0.001,0.10,0.04),18,Some(Motion::Learned(i)));a.sign(["TEA","FIX","FM"][i],x,2.05,z,0.118,k);}
        for j in 0..5{
            let p=Vec3::new(x,1.66,z);
            a.block(p,Vec3::splat(0.062),k,Some(Motion::Orbit(p,j as f32*1.26)));
        }
    }
    for i in 1..=225{
        let p=Vec3::new(((i*117)%227) as f32*0.055-6.2,((i*37)%229) as f32*0.05,((i*71)%233) as f32*0.113-13.);
        a.block(p,Vec3::new(0.012,0.18,0.012),if i%7==0{7}else{15},Some(Motion::Rain(p)));
    }
    for (n,k) in [4,6,5].into_iter().enumerate(){a.courier(n,k);}
    for (x,z,k) in [(-3.,6.,4),(3.,0.,5),(-3.,-6.,7),(0.,-9.,6),(1.,10.,8)]{
        cmd.spawn((PointLight{color:rgb(COLORS[k]),intensity:92000.,range:10.,..default()},Transform::from_xyz(x,3.6,z)));
    }
    cmd.spawn((DirectionalLight{illuminance:3200.,color:rgb(0xc5caff),..default()},Transform::from_xyz(4.,9.,5.).looking_at(Vec3::ZERO,Vec3::Y)));
    cmd.spawn((Camera3d::default(),Transform::from_xyz(0.,3.,13.),DistanceFog{color:rgb(0x391558),falloff:FogFalloff::Linear{start:8.,end:34.},..default()}));
    cmd.spawn((Readout,Text::new("RAINLINE"),TextColor(rgb(0xbaffee)),BackgroundColor(Color::srgba(0.025,0.02,0.09,0.91)),
        Node{position_type:PositionType::Absolute,left:Val::Px(14.),bottom:Val::Px(12.),max_width:Val::Percent(96.),..default()}));
}
