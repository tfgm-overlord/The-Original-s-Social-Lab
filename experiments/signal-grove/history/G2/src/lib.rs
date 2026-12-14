// Single active model per WebAssembly instance. The host saves all five slots.
use std::cell::RefCell;
#[derive(Default)]
struct Model {
    w: [f32; 5],
    graph: u32,
    task: u32,
    seed: u32,
}
fn random(s: &mut u32) -> f32 {
    *s = s.wrapping_mul(1664525).wrapping_add(1013904223);
    (*s >> 8) as f32 / 8388608. - 1.
}
impl Model {
    fn features(&self, x: f32, y: f32) -> [f32; 5] {
        [
            1.,
            x,
            y,
            if self.graph & 1 != 0 { x * y } else { 0. },
            if self.graph & 2 != 0 {
                x * x + y * y
            } else {
                0.
            },
        ]
    }
    fn infer(&self, a: [f32; 5]) -> f32 {
        let z: f32 = self.w.iter().zip(a).map(|(w, x)| w * x).sum();
        1. / (1. + (-z).exp())
    }
    fn sample(&self, i: u32, test: bool) -> ([f32; 5], f32) {
        let mut s = i.wrapping_mul(2654435761) ^ if test { 0x75c1239 } else { self.seed };
        let x = random(&mut s);
        let y = random(&mut s);
        let on = match self.task {
            0 => x + y > 0.,
            1 => x * y > 0.,
            _ => x * x + y * y < 0.64,
        };
        (self.features(x, y), on as u8 as f32)
    }
    fn train(&mut self, n: u32) {
        for _ in 0..n {
            for i in 0..256 {
                let (a, t) = self.sample(i, false);
                let d = (t - self.infer(a)) * 0.14;
                for (w, f) in self.w.iter_mut().zip(a) {
                    *w += d * f
                }
            }
        }
    }
    fn score(&self) -> u32 {
        (0..512)
            .filter(|i| {
                let (a, t) = self.sample(*i, true);
                (self.infer(a) >= 0.5) == (t > 0.)
            })
            .count() as u32
    }
}
thread_local! {static M:RefCell<Model>=RefCell::new(Model::default());}
#[no_mangle]
pub extern "C" fn create(seed: u32, task: u32, graph: u32) {
    let mut s = seed;
    M.with(|m| {
        *m.borrow_mut() = Model {
            seed,
            task,
            graph,
            w: std::array::from_fn(|_| random(&mut s) * 0.05),
        }
    })
}
#[no_mangle]
pub extern "C" fn weight(i: usize) -> f32 {
    M.with(|m| m.borrow().w[i])
}
#[no_mangle]
pub extern "C" fn restore(i: usize, v: f32) {
    M.with(|m| m.borrow_mut().w[i] = v)
}
#[no_mangle]
pub extern "C" fn train(n: u32) {
    M.with(|m| m.borrow_mut().train(n))
}
#[no_mangle]
pub extern "C" fn score() -> u32 {
    M.with(|m| m.borrow().score())
}
#[no_mangle]
pub extern "C" fn infer(x: f32, y: f32) -> f32 {
    M.with(|m| {
        let m = m.borrow();
        m.infer(m.features(x, y))
    })
}
#[no_mangle]
pub extern "C" fn bench(n: u32) -> f32 {
    M.with(|m| {
        let m = m.borrow();
        let mut s = 123;
        let mut v = 0.;
        for _ in 0..n {
            v += m.infer(m.features(random(&mut s), random(&mut s)))
        }
        v
    })
}
#[test]
fn trials() {
    for (t, g) in [(0, 0), (1, 1), (2, 2)] {
        for s in 1..101 {
            create(s, t, g);
            train(16);
            assert!(score() >= 461, "{} {} {}", s, t, score());
            if t != 0 {
                create(s, t, 0);
                train(16);
                assert!(score() < 461)
            }
        }
    }
}
#[test]
fn replay() {
    create(32, 1, 1);
    train(8);
    let w: [f32; 5] = std::array::from_fn(weight_at);
    let p = infer(0.2, -0.8);
    create(32, 1, 1);
    for (i, v) in w.into_iter().enumerate() {
        restore(i, v)
    }
    assert_eq!(infer(0.2, -0.8), p)
}
#[cfg(test)]
fn weight_at(i: usize) -> f32 {
    weight(i)
}

// Six training phrases. IDs 0-5 are sun, moon, brings, light, shade, mist.
// Each table row stores six logits for a shared or specific context.
thread_local! {static L:RefCell<[[f32;6];3]>=RefCell::new([[0.;6];3]);}
#[no_mangle]
pub extern "C" fn reset_words(){L.with(|w|*w.borrow_mut()=[[0.;6];3]);}
fn probs(row:[f32;6])->[f32;6] {
 let max=row.iter().copied().fold(f32::NEG_INFINITY,f32::max);
 let p=row.map(|v|(v-max).exp());
 let sum=p.iter().sum::<f32>();
 p.map(|v|v/sum)
}
#[no_mangle]
pub extern "C" fn chance(context:usize,id:usize)->f32{
 L.with(|w|probs(w.borrow()[context])[id])
}
#[no_mangle]
pub extern "C" fn learn_words(wide:bool,epochs:u32){
 L.with(|cell|{
 let mut table=cell.borrow_mut();
 for _ in 0..epochs{
 for c in if wide {1..3} else {0..1}{
 let targets=match c{0=>[0.,0.,0.,0.5,0.5,0.],1=>[0.,0.,0.,1.,0.,0.],_=>[0.,0.,0.,0.,1.,0.]};
 let p=probs(table[c]);
 for i in 0..6{table[c][i]+=0.8*(targets[i]-p[i]);}
 }
 }
 })
}
#[test]
fn context_lesson(){
 reset_words();
 assert!((chance(0,3)-1./6.).abs()<0.001);
 learn_words(false,40);
 assert!((chance(0,3)-chance(0,4)).abs()<0.001);
 learn_words(true,40);
 assert!(chance(1,3)>0.94 && chance(2,4)>0.94 && chance(1,5)<0.02);
 reset_words();
 assert_eq!(chance(1,3),chance(1,5));
}
