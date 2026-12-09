import AuthenticationServices
import SwiftRs
import Tauri
import UIKit
import WebKit

struct ConnexionArgs: Decodable {
  // SHA-256 (hexadécimal) du nonce aléatoire gardé par le JavaScript
  let nonce: String
}

class ConnexionApplePlugin: Plugin, ASAuthorizationControllerDelegate,
  ASAuthorizationControllerPresentationContextProviding
{
  private var demandeEnCours: Invoke?
  private var controleur: ASAuthorizationController?

  @objc public func connexion(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(ConnexionArgs.self)
    DispatchQueue.main.async {
      if let precedente = self.demandeEnCours {
        precedente.reject("Connexion Apple remplacée par une nouvelle demande.", code: "annule")
      }
      let requete = ASAuthorizationAppleIDProvider().createRequest()
      requete.requestedScopes = [.fullName, .email]
      requete.nonce = args.nonce
      let controleur = ASAuthorizationController(authorizationRequests: [requete])
      controleur.delegate = self
      controleur.presentationContextProvider = self
      self.demandeEnCours = invoke
      self.controleur = controleur
      controleur.performRequests()
    }
  }

  func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
    if let fenetre = manager.viewController?.view.window { return fenetre }
    let fenetres = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
    return fenetres.first(where: { $0.isKeyWindow }) ?? fenetres.first ?? ASPresentationAnchor()
  }

  func authorizationController(
    controller: ASAuthorizationController,
    didCompleteWithAuthorization authorization: ASAuthorization
  ) {
    guard let invoke = demandeEnCours else { return }
    demandeEnCours = nil
    self.controleur = nil
    guard let identifiant = authorization.credential as? ASAuthorizationAppleIDCredential,
      let jetonData = identifiant.identityToken,
      let jeton = String(data: jetonData, encoding: .utf8)
    else {
      invoke.reject("Apple n'a pas renvoyé de jeton d'identité.", code: "sans_jeton")
      return
    }
    var reponse: JsonObject = [
      "identityToken": jeton,
      "user": identifiant.user,
    ]
    if let code = identifiant.authorizationCode, let texte = String(data: code, encoding: .utf8) {
      reponse["authorizationCode"] = texte
    }
    // Apple ne donne le nom et l'e-mail qu'à la toute première connexion
    if let prenom = identifiant.fullName?.givenName { reponse["prenom"] = prenom }
    if let nom = identifiant.fullName?.familyName { reponse["nom"] = nom }
    if let email = identifiant.email { reponse["email"] = email }
    invoke.resolve(reponse)
  }

  func authorizationController(
    controller: ASAuthorizationController, didCompleteWithError error: Error
  ) {
    guard let invoke = demandeEnCours else { return }
    demandeEnCours = nil
    self.controleur = nil
    let code = (error as? ASAuthorizationError)?.code
    if code == .canceled {
      invoke.reject("Connexion Apple annulée.", code: "annule")
    } else {
      invoke.reject(error.localizedDescription, code: "erreur")
    }
  }
}

@_cdecl("init_plugin_connexion_apple")
func initPlugin() -> Plugin {
  return ConnexionApplePlugin()
}
