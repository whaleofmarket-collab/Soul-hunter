//! Side-view combat simulation shared by native and browser builds.
pub mod combat;

/// Input order breaks ties. The boss goes last. A facing of zero is unrestricted.
pub fn nearest(points: &[[f64; 2]], x: f64, y: f64, reach: f64, facing: f64) -> Option<usize> {
    let mut limit = reach * reach;
    let mut result = None;
    for (i, &[px, py]) in points.iter().enumerate() {
        let dx = px - x;
        let dy = py - y;
        if dx * facing < -10.0 {
            continue;
        }
        let distance = dx * dx + dy * dy;
        if distance < limit {
            result = Some(i);
            limit = distance;
        }
    }
    result
}

#[cfg(target_arch = "wasm32")]
mod browser {
    use std::cell::RefCell;

    // One fixed buffer per instance. JS writes chest coordinates before each
    // synchronous query. No allocator calls or callbacks during a scan.
    const MAX: usize = 1024;
    thread_local! {
        static POINTS: RefCell<[[f64; 2]; MAX]> = const { RefCell::new([[0.0; 2]; MAX]) };
    }

    #[no_mangle]
    pub extern "C" fn capacity() -> usize { MAX }

    #[no_mangle]
    pub extern "C" fn coordinates() -> *mut [f64; 2] {
        POINTS.with(|p| p.borrow_mut().as_mut_ptr())
    }

    #[no_mangle]
    pub extern "C" fn select_target(n: usize, x: f64, y: f64, reach: f64, facing: f64) -> i32 {
        if n > MAX { return -2; }
        POINTS.with(|p| {
            super::nearest(&p.borrow()[..n], x, y, reach, facing).map_or(-1, |i| i as i32)
        })
    }
}

#[cfg(test)]
mod tests {
    use super::nearest;

    #[test]
    fn empty_and_exact_range_miss() {
        assert_eq!(nearest(&[], 0., 0., 5., 0.), None);
        assert_eq!(nearest(&[[3., 4.]], 0., 0., 5., 0.), None);
    }

    #[test]
    fn keeps_first_on_tie() {
        assert_eq!(nearest(&[[4., 3.], [3., 4.]], 0., 0., 6., 1.), Some(0));
    }

    #[test]
    fn respects_facing_and_familiar_vision() {
        let points = [[-11., 0.], [20., 0.]];
        assert_eq!(nearest(&points, 0., 0., 30., 1.), Some(1));
        assert_eq!(nearest(&points, 0., 0., 30., -1.), Some(0));
        assert_eq!(nearest(&points, 0., 0., 30., 0.), Some(0));
        assert_eq!(nearest(&points, -1., 0., 30., 1.), Some(0));
    }
}
