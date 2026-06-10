const Request = require("../models/Request");

// ── GET ALL REQUESTS ──
exports.getRequests = async (req, res) => {
  try {
    let query = {};
    if (!req.user.isAdmin) {
      query.userId = req.user.id;
    }
    const results = await Request.find(query).sort({ start: 1 });

    const formatted = results.map(r => ({
      id: r._id,
      title: r.title,
      start: r.start,
      end: r.end,
      color: r.color,
      extendedProps: {
        status: r.status,
        client_name: r.clientName,
        client_email: r.clientEmail,
        company_name: r.companyName,
        problem_desc: r.problemDesc,
        phone: r.phone,
      }
    }));

    res.json(formatted);
  } catch (err) {
    console.error("Get Requests Error:", err);
    res.status(500).json({ message: "Erreur lors du chargement des demandes." });
  }
};

// ── CREATE NEW REQUEST ──
exports.addRequest = async (req, res) => {
  try {
    const { client_name, client_email, company_name, problem_desc, phone, start, end } = req.body;

    if (!client_name || !client_email || !problem_desc || !start || !end) {
      return res.status(400).json({ message: "Veuillez remplir les informations obligatoires (Nom, Email, Problème)." });
    }

    await Request.create({
      title: `${company_name} - Problème`,
      start, end,
      userId: req.user.id,
      status: "pending",
      color: "#d63384", // var(--pk1) for pending
      clientName: client_name,
      clientEmail: client_email,
      companyName: company_name || "Non spécifié",
      problemDesc: problem_desc,
      phone: phone || "",
    });

    res.json({ success: true, message: "Votre demande a été envoyée avec succès." });
  } catch (err) {
    console.error("Add Request Error:", err);
    res.status(500).json({ message: "Erreur lors de l'envoi de la demande." });
  }
};

// ── UPDATE STATUS (ADMIN ONLY) ──
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["accepted", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ message: "Statut invalide." });
    }

    let color = "#d63384"; // pending (var(--pk1))
    if (status === "accepted") color = "#7c3aed"; // accepted (var(--vio))
    if (status === "rejected") color = "#9e9e9e"; // rejected (var(--grey))

    const updated = await Request.findByIdAndUpdate(req.params.id, { status, color }, { new: true });
    if (!updated) return res.status(404).json({ message: "Demande introuvable." });

    res.json({ success: true, message: `Demande mise à jour: ${status}` });
  } catch (err) {
    console.error("Update Status Error:", err);
    res.status(500).json({ message: "Erreur lors de la mise à jour." });
  }
};

// ── DELETE REQUEST ──
exports.deleteRequest = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    if (!req.user.isAdmin) query.userId = req.user.id;

    const deleted = await Request.findOneAndDelete(query);
    if (!deleted) return res.status(404).json({ message: "Demande introuvable ou non autorisée." });

    res.json({ success: true, message: "Demande supprimée." });
  } catch (err) {
    res.status(500).json({ message: "Erreur lors de la suppression." });
  }
};
