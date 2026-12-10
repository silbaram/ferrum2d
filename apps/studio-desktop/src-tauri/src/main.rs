// Release builds are GUI apps on Windows: without this, a console window opens beside Studio.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    ferrum_studio_desktop_lib::run();
}
