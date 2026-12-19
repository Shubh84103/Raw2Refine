import { Router } from "express";
import multer from "multer";
import { prisma } from "../lib/prisma";
import { type AuthenticatedRequest, requireAuth } from "../lib/auth";
import {
  readStoredFile,
  saveUploadedBuffer,
  validateUploadBuffer,
} from "../lib/storage";
import { logAudit } from "../engines/auditAndNotify";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get("/skills", async (_req, res) => {
  const skills = await prisma.skill.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  res.json({ skills });
});

router.get("/meta/institutions", async (_req, res) => {
  const institutions = await prisma.institutionProfile.findMany({
    include: { departments: { orderBy: { name: "asc" } } },
    orderBy: { name: "asc" },
  });
  res.json({ institutions });
});

router.get("/notifications", requireAuth(), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.notification.count({
      where: { userId: session.userId, isRead: false },
    }),
  ]);
  res.json({ notifications, unreadCount });
});

router.patch("/notifications", requireAuth(), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const body = req.body ?? {};
  if (body.markAll) {
    await prisma.notification.updateMany({
      where: { userId: session.userId, isRead: false },
      data: { isRead: true },
    });
  } else if (typeof body.id === "string") {
    await prisma.notification.updateMany({
      where: { id: body.id, userId: session.userId },
      data: { isRead: true },
    });
  }
  res.json({ ok: true });
});

router.get("/certificates", requireAuth(), async (req: AuthenticatedRequest, res) => {
  const certificates = await prisma.uploadedCertificate.findMany({
    where: { userId: req.session!.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json({ certificates });
});

router.post(
  "/certificates",
  requireAuth(["STUDENT", "FACULTY"]),
  upload.single("file"),
  async (req: AuthenticatedRequest, res) => {
    try {
      const session = req.session!;
      const title = String(req.body?.title ?? "").trim();
      const issuer = String(req.body?.issuer ?? "").trim();
      const category = String(
        req.body?.category ?? "Course Certificate"
      ).trim();
      const issueDateStr = String(req.body?.issueDate ?? "").trim();
      const file = req.file;

      if (!title || !issuer || !issueDateStr) {
        res
          .status(400)
          .json({ error: "Title, issuer, and issue date are required" });
        return;
      }
      if (!file) {
        res.status(400).json({
          error: "A valid certificate file (PDF, PNG, JPEG, WEBP) is required",
        });
        return;
      }

      const validationErr = validateUploadBuffer(file.mimetype, file.size);
      if (validationErr) {
        res.status(400).json({ error: validationErr });
        return;
      }

      const stored = await saveUploadedBuffer({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        folder: "certificates",
      });

      const certificate = await prisma.uploadedCertificate.create({
        data: {
          userId: session.userId,
          title,
          issuer,
          category,
          issueDate: new Date(issueDateStr),
          fileName: stored.fileName,
          filePath: stored.storedPath,
          storageProvider: stored.storageProvider,
          fileSize: stored.fileSize,
          mimeType: stored.mimeType,
          verificationNote:
            "Supporting certificate only — platform skill proficiency requires verified assessments.",
        },
      });

      await logAudit({
        actorId: session.userId,
        actorRole: session.role,
        action: "CERTIFICATE_UPLOADED",
        entityType: "UploadedCertificate",
        entityId: certificate.id,
        details: { title, issuer, storageProvider: stored.storageProvider },
      });

      res.status(201).json({ certificate });
    } catch (err) {
      console.error("Certificate upload error:", err);
      res.status(500).json({ error: "Failed to upload certificate" });
    }
  }
);

router.get(
  "/uploads/:folder/:filename",
  requireAuth(),
  async (req: AuthenticatedRequest, res) => {
    const session = req.session!;
    const folder = String(req.params.folder ?? "");
    const filename = String(req.params.filename ?? "");

    if (!folder || !filename || folder.includes("..") || filename.includes("..")) {
      res.status(403).json({ error: "Invalid file path" });
      return;
    }

    const expectedPath = `/api/uploads/${folder}/${filename}`;
    const cert = await prisma.uploadedCertificate.findFirst({
      where: { filePath: expectedPath },
      include: {
        user: {
          select: {
            studentProfile: { select: { portfolioPublic: true } },
          },
        },
      },
    });

    if (cert && cert.userId !== session.userId) {
      const canInspect = ["EMPLOYER", "INSTITUTION", "FACULTY"].includes(
        session.role
      );
      const isPublic = cert.user.studentProfile?.portfolioPublic ?? true;
      if (!canInspect || (session.role === "EMPLOYER" && !isPublic)) {
        res.status(403).json({ error: "Forbidden: private document" });
        return;
      }
    }

    try {
      const file = await readStoredFile({
        folder,
        filename,
        storageProvider: cert?.storageProvider,
      });
      res.setHeader("Content-Type", cert?.mimeType || file.contentType);
      res.setHeader("Content-Disposition", "inline");
      res.send(file.buffer);
    } catch {
      res.status(404).json({ error: "File not found" });
    }
  }
);

export default router;
