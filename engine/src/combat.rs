//! One simulation step per call. The browser resolves events in encounter order.
const DT: f64 = 1.0 / 60.0;

#[derive(Debug, PartialEq)]
#[repr(u32)]
pub enum Event { None, Damage, Reflect, Arrive, Expire, Stun }

fn sign(x: f64) -> f64 { if x >= 0.0 { 1.0 } else { -1.0 } }

pub fn projectile(x: &mut f64, velocity: &mut f64, returning: bool, target: f64,
                  player: f64, guarding: bool) -> Event {
    *x += *velocity * DT;
    if returning {
        if (*x - target) * *velocity >= 0.0 { return Event::Arrive; }
    } else if (*x - player).abs() < if guarding { 60.0 } else { 21.0 } {
        if !guarding { return Event::Damage; }
        *velocity = sign(target - *x) * 660.0;
        return Event::Reflect;
    } else if !(0.0..=960.0).contains(x) {
        return Event::Expire;
    }
    Event::None
}

#[derive(Clone, Copy, PartialEq, Debug)]
#[repr(u32)]
pub enum Phase { Hunt, Warn, Leap, Stun }

pub struct Predator {
    pub x: f64,
    pub time: f64,
    pub dir: f64,
    pub phase: Phase,
}

impl Predator {
    pub fn advance(&mut self, player: f64, guarding: bool) -> Event {
        self.time -= DT;
        let mut event = Event::None;
        match self.phase {
            Phase::Hunt => {
                self.dir = sign(player - self.x);
                if (player - self.x).abs() > 195.0 { self.x += self.dir * DT * 105.0; }
                if self.time <= 0.0 {
                    self.phase = Phase::Warn;
                    self.time = 0.85;
                }
            }
            Phase::Warn if self.time <= 0.0 => {
                self.phase = Phase::Leap;
                self.time = 0.46;
            }
            Phase::Leap => {
                self.x = (self.x + self.dir * 760.0 * DT).clamp(38.0, 922.0);
                if (self.x - player).abs() < 42.0 {
                    if guarding {
                        self.phase = Phase::Stun;
                        self.time = 3.0;
                        return Event::Stun;
                    }
                    event = Event::Damage;
                }
                if self.time <= 0.0 {
                    self.phase = Phase::Stun;
                    self.time = 1.1;
                }
            }
            Phase::Stun if self.time <= 0.0 => {
                self.phase = Phase::Hunt;
                self.time = 1.8;
            }
            _ => {}
        }
        event
    }
}

#[cfg(target_arch="wasm32")]
mod wasm {
    use super::*;
    use std::cell::RefCell;
    // Dedicated synchronous output buffer. No alias with classic target coordinates.
    thread_local! {
        static RESULT: RefCell<[f64;4]> = const { RefCell::new([0.0;4]) };
    }
    #[no_mangle]
    pub extern "C" fn combat_result() -> *mut f64 {
        RESULT.with(|r| r.borrow_mut().as_mut_ptr())
    }
    #[no_mangle]
    pub extern "C" fn bolt_step(mut x:f64, mut v:f64, returning:u32, target:f64,
                                player:f64, guard:u32) -> u32 {
        let event=projectile(&mut x,&mut v,returning!=0,target,player,guard!=0);
        RESULT.with(|r| *r.borrow_mut()=[x,v,0.0,0.0]);
        event as u32
    }
    #[no_mangle]
    pub extern "C" fn predator_step(x:f64,time:f64,dir:f64,state:u32,
                                    player:f64,guard:u32) -> u32 {
        let phase=match state {
            0=>Phase::Hunt, 1=>Phase::Warn, 2=>Phase::Leap, _=>Phase::Stun
        };
        let mut p=Predator{x,time,dir,phase};
        let event=p.advance(player,guard!=0);
        RESULT.with(|r| *r.borrow_mut()=[p.x,p.time,p.dir,p.phase as u32 as f64]);
        event as u32
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn guard_edges_and_return() {
        let mut x=155.0;
        let mut v=300.0;
        assert_eq!(projectile(&mut x,&mut v,false,140.0,100.0,true),Event::None);
        x=154.0;
        assert_eq!(projectile(&mut x,&mut v,false,140.0,100.0,true),Event::Reflect);
        assert_eq!(v,-660.0);
        assert_eq!(projectile(&mut x,&mut v,true,140.0,100.0,false),Event::None);
        assert_eq!(projectile(&mut x,&mut v,true,140.0,100.0,false),Event::Arrive);
    }

    #[test]
    fn warning_locks_direction_and_guard_interrupts_leap() {
        let mut p=Predator{x:250.0,time:0.0,dir:1.0,phase:Phase::Hunt};
        p.advance(200.0,false);
        assert_eq!(p.phase,Phase::Warn);
        p.time=0.0;
        p.advance(500.0,false);
        assert_eq!(p.phase,Phase::Leap);
        assert_eq!(p.dir,-1.0);
        assert_eq!(p.advance(240.0,true),Event::Stun);
        assert_eq!(p.time,3.0);
    }
}
