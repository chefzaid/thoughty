import { renderLinkEmail } from './account-link-emails';

const URL_WITH_QUOTES = 'https://thoughty.example/complete-sign-up?token=abc&x="1"';

describe('renderLinkEmail', () => {
  it('writes the sign-up link in French, with the link escaped in HTML and whole in the text', () => {
    const email = renderLinkEmail('signUpLink', URL_WITH_QUOTES, 'fr');

    expect(email.subject).toBe('Terminez la création de votre compte Thoughty');
    expect(email.html).toContain('<div lang="fr"');
    expect(email.html).toContain('Créer mon compte');
    expect(email.html).toContain('expire dans 24 heures');
    expect(email.html).toContain('href="https://thoughty.example/complete-sign-up?token=abc&amp;x=&quot;1&quot;"');
    expect(email.html).toContain('copiez ce lien dans votre navigateur');
    expect(email.text).toContain(URL_WITH_QUOTES);
    expect(email.text).toContain('saisissez le mot de passe choisi');
    expect(email.text).not.toContain('Finish');
  });

  it('writes the notice to an address with an account in French, with no link but the sign-in page', () => {
    const email = renderLinkEmail('signUpNotice', 'https://thoughty.example/login', 'fr');

    expect(email.subject).toBe('Quelqu’un a tenté de s’inscrire à Thoughty avec votre adresse e-mail');
    expect(email.html).toContain('Se connecter');
    expect(email.html).not.toContain('copiez ce lien');
    expect(email.text).toContain('« Mot de passe oublié ? »');
    expect(email.text).toContain('https://thoughty.example/login');
  });

  it('writes the address verification in French', () => {
    const email = renderLinkEmail('emailVerification', 'https://thoughty.example/verify-email?token=1', 'fr');

    expect(email.subject).toBe('Vérifiez votre adresse e-mail Thoughty');
    expect(email.html).toContain('Vérifier mon adresse');
    expect(email.text).toContain('https://thoughty.example/verify-email?token=1');
  });

  it('writes the password reset link in French, with the link escaped in HTML and whole in the text', () => {
    const url = 'https://thoughty.example/reset-password?token=abc&x="1"';
    const email = renderLinkEmail('passwordReset', url, 'fr');

    expect(email.subject).toBe('Réinitialisez votre mot de passe Thoughty');
    expect(email.html).toContain('<div lang="fr"');
    expect(email.html).toContain('Réinitialiser mon mot de passe');
    expect(email.html).toContain('expire dans 1 heure');
    expect(email.html).toContain('href="https://thoughty.example/reset-password?token=abc&amp;x=&quot;1&quot;"');
    expect(email.html).toContain('copiez ce lien dans votre navigateur');
    expect(email.html).not.toContain('x="1"');
    expect(email.text).toContain(url);
    expect(email.text).toContain('votre mot de passe reste inchangé');
    expect(email.text).not.toContain('Reset');
  });

  it('writes the password reset link in English', () => {
    const email = renderLinkEmail('passwordReset', 'https://thoughty.example/reset-password?token=1', 'en');

    expect(email.subject).toBe('Reset your Thoughty password');
    expect(email.html).toContain('<div lang="en"');
    expect(email.html).toContain('Reset my password');
    expect(email.html).toContain('expires in 1 hour');
    expect(email.html).toContain('If the button doesn&#39;t work');
    expect(email.text).toContain('https://thoughty.example/reset-password?token=1');
    expect(email.text).toContain('your password stays the same');
  });

  it.each([undefined, 'en', 'de', ''])('writes English for %p', (language) => {
    const email = renderLinkEmail('signUpLink', 'https://thoughty.example/x', language);

    expect(email.subject).toBe('Finish creating your Thoughty account');
    expect(email.html).toContain('<div lang="en"');
    expect(email.html).toContain('Create my account');
  });

  it('writes every link email in Spanish, with the link whole where it carries a token', () => {
    const signUp = renderLinkEmail('signUpLink', URL_WITH_QUOTES, 'es');
    expect(signUp.subject).toBe('Termina de crear tu cuenta de Thoughty');
    expect(signUp.html).toContain('<div lang="es"');
    expect(signUp.html).toContain('Crear mi cuenta');
    expect(signUp.html).toContain('copia y pega este enlace en tu navegador');
    expect(signUp.text).toContain(URL_WITH_QUOTES);
    expect(signUp.text).not.toContain('Finish');

    const notice = renderLinkEmail('signUpNotice', 'https://thoughty.example/login', 'es');
    expect(notice.subject).toBe('Alguien intentó registrarse en Thoughty con tu correo');
    expect(notice.text).toContain('«¿Olvidaste tu contraseña?»');
    expect(notice.html).not.toContain('copia y pega');

    const verification = renderLinkEmail('emailVerification', 'https://thoughty.example/verify-email?token=1', 'es');
    expect(verification.subject).toBe('Verifica tu correo de Thoughty');
    expect(verification.html).toContain('Verificar mi correo');
    expect(verification.text).toContain('caduca en 24 horas');

    const reset = renderLinkEmail('passwordReset', 'https://thoughty.example/reset-password?token=abc', 'es');
    expect(reset.subject).toBe('Restablece tu contraseña de Thoughty');
    expect(reset.html).toContain('Restablecer mi contraseña');
    expect(reset.text).toContain('caduca en 1 hora');
    expect(reset.text).toContain('tu contraseña no cambia');
  });
});
