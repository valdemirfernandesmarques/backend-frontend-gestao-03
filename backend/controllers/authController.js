// backend/controllers/authController.js
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { User, PasswordResetToken } = require("../models");

// ================================
// SMTP (carregamento seguro)
// ================================
let nodemailer = null;

try {
  nodemailer = require("nodemailer");
} catch (err) {
  console.warn("⚠️ Nodemailer não instalado. E-mails não serão enviados.");
}

// ================================
// LOGIN
// ================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "E-mail e senha são obrigatórios" });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: "Usuário não encontrado" });
    }

    const senhaValida = await bcrypt.compare(password, user.password);
    if (!senhaValida) {
      return res.status(401).json({ error: "Senha inválida" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        perfil: user.perfil,
        escolaId: user.escolaId,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({ token });
  } catch (error) {
    console.error("❌ Erro no login:", error);
    return res.status(500).json({ error: "Erro interno no servidor" });
  }
};

// ================================
// ESQUECI A SENHA
// ================================
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    console.log("🔑 [forgotPassword] Iniciando solicitação para:", email);

    if (!email) {
      return res.status(400).json({ error: "E-mail é obrigatório" });
    }

    const user = await User.findOne({ where: { email } });
    console.log("🔑 [forgotPassword] Busca de usuário concluída. Encontrado?", !!user);

    // 🔒 Segurança: nunca revelar se existe
    if (!user) {
      return res.json({
        message:
          "Se o e-mail existir, você receberá um link para redefinir sua senha.",
      });
    }

    // 🔐 Token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1h

    // Remove tokens antigos
    await PasswordResetToken.destroy({
      where: { userId: user.id },
    });

    // Cria novo token
    await PasswordResetToken.create({
      userId: user.id,
      token,
      expiresAt,
    });
    console.log("🔑 [forgotPassword] Token salvo no banco com sucesso.");

    const rawFrontendUrl = (process.env.FRONTEND_URL || "https://gestaoemdanca.com.br")
      .replace(/[\[\]\s]/g, "")
      .replace(/\/+$/, "");
    const frontendUrl = rawFrontendUrl.startsWith("http")
      ? rawFrontendUrl
      : `https://${rawFrontendUrl}`;

    const resetLink = `${frontendUrl}/reset-password/${token}`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif;">
        <h2>Recuperação de Senha</h2>
        <p>Você solicitou a redefinição de senha.</p>
        <p>Clique no botão abaixo para criar uma nova senha:</p>
        <p>
          <a href="${resetLink}"
             style="display:inline-block;padding:10px 20px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px;">
            Redefinir senha
          </a>
        </p>
        <p>Este link expira em 1 hora.</p>
      </div>
    `;

    // ================================
    // ENVIO DE E-MAIL REAL (BREVO API HTTPS -> FALLBACK SMTP)
    // ================================
    const brevoApiKey = (process.env.BREVO_API_KEY || "").trim();
    const rawSenderEmail = (process.env.MAIL_FROM_EMAIL || "").replace(/[\[\]\s"']/g, "");
    const senderEmail = rawSenderEmail.includes("@")
      ? rawSenderEmail
      : "valdemir.m@aluno.ifsc.edu.br";
    const senderName = (process.env.MAIL_FROM_NAME || "Gestão em Dança").replace(/[\[\]"']/g, "").trim();

    if (brevoApiKey) {
      console.log("🔑 [forgotPassword] Enviando via Brevo API...");
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "accept": "application/json",
          "api-key": brevoApiKey,
          "content-type": "application/json",
        },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: user.email }],
          subject: "Recuperação de senha",
          htmlContent: htmlContent,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("❌ Erro Brevo API:", data);
        return res.status(500).json({ error: "Erro ao enviar e-mail de recuperação" });
      }

      console.log("📧 E-mail de recuperação enviado via Brevo API para:", user.email, data);
    } else if (nodemailer) {
      const transporter = nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT),
        secure: process.env.MAIL_SECURE === "true",
        auth: {
          user: process.env.MAIL_USER,
          pass: process.env.MAIL_PASS,
        },
      });

      await transporter.sendMail({
        from: `"${senderName}" <${senderEmail}>`,
        to: user.email,
        subject: "Recuperação de senha",
        html: htmlContent,
      });

      console.log("📧 E-mail de recuperação enviado via SMTP para:", user.email);
    } else {
      console.log("⚠️ Token gerado (modo DEV):", resetLink);
    }

    return res.json({
      message:
        "Se o e-mail existir, você receberá um link para redefinir sua senha.",
    });
  } catch (error) {
    console.error("❌ Erro ao solicitar recuperação de senha:", error);
    return res.status(500).json({ error: "Erro interno no servidor" });
  }
};

// ================================
// RESETAR SENHA
// ================================
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: "Senha é obrigatória" });
    }

    const resetToken = await PasswordResetToken.findOne({
      where: { token },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      return res.status(400).json({ error: "Token inválido ou expirado" });
    }

    const user = await User.findByPk(resetToken.userId);
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    user.password = await bcrypt.hash(password, 10);
    await user.save();

    await resetToken.destroy();

    return res.json({ message: "Senha alterada com sucesso" });
  } catch (error) {
    console.error("❌ Erro ao redefinir senha:", error);
    return res.status(500).json({ error: "Erro interno no servidor" });
  }
};