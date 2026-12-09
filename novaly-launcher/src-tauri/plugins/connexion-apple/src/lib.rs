//! « Se connecter avec Apple » natif (AuthenticationServices) pour l'appli iOS de Novaly.
//! Le JavaScript appelle `plugin:connexion-apple|connexion` avec le SHA-256 (hex) d'un nonce
//! aléatoire ; on renvoie le jeton d'identité Apple, que le JS donne à Firebase Auth.
//! Ce plugin n'est ajouté qu'à la version iOS (voir src-tauri/Cargo.toml).

use serde_json::{json, Value};
use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

#[cfg(target_os = "ios")]
use tauri::Manager;

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_connexion_apple);

#[cfg(target_os = "ios")]
struct Natif<R: Runtime>(tauri::plugin::PluginHandle<R>);

#[tauri::command]
async fn connexion<R: Runtime>(app: tauri::AppHandle<R>, nonce: String) -> Result<Value, Value> {
    #[cfg(target_os = "ios")]
    {
        let natif = app.try_state::<Natif<R>>().ok_or_else(|| {
            json!({ "code": "indisponible", "message": "Connexion Apple indisponible sur cet appareil." })
        })?;
        // L'erreur garde son code (« annule » si le joueur ferme la fenêtre Apple)
        natif
            .0
            .run_mobile_plugin_async::<Value>("connexion", json!({ "nonce": nonce }))
            .await
            .map_err(|e| match e {
                tauri::plugin::mobile::PluginInvokeError::InvokeRejected(r) => {
                    json!({ "code": r.code, "message": r.message })
                }
                autre => json!({ "code": "erreur", "message": autre.to_string() }),
            })
    }
    #[cfg(not(target_os = "ios"))]
    {
        let _ = (app, nonce);
        Err(json!({ "code": "indisponible", "message": "Connexion Apple disponible uniquement sur iPhone." }))
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("connexion-apple")
        .invoke_handler(tauri::generate_handler![connexion])
        .setup(|app, api| {
            #[cfg(target_os = "ios")]
            {
                let handle = api.register_ios_plugin(init_plugin_connexion_apple)?;
                app.manage(Natif(handle));
            }
            #[cfg(not(target_os = "ios"))]
            let _ = (app, api);
            Ok(())
        })
        .build()
}
