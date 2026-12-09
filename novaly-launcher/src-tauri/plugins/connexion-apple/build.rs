// Plugin compilé uniquement pour iOS (voir src-tauri/Cargo.toml) : le code Swift est dans ios/.
const COMMANDS: &[&str] = &["connexion"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).ios_path("ios").build();
}
