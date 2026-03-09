import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import { authMiddleware } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

// Публичный список статей (для сайта)
router.get('/', async (_req, res) => {
  try {
    const articles = await prisma.article.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        coverUrl: true,
        createdAt: true,
      },
    });
    res.json(articles);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка загрузки статей' });
  }
});

// Публичная одна статья по slug
router.get('/slug/:slug', async (req, res) => {
  try {
    const article = await prisma.article.findUnique({
      where: { slug: req.params.slug },
    });
    if (!article) return res.status(404).json({ error: 'Статья не найдена' });
    res.json(article);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка загрузки статьи' });
  }
});

// --- Защищённые маршруты (админ) ---
const adminRouter = Router();
adminRouter.use(authMiddleware);

adminRouter.get('/list', async (_req, res) => {
  try {
    const articles = await prisma.article.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(articles);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка загрузки статей' });
  }
});

adminRouter.post('/', upload.single('cover'), async (req, res) => {
  try {
    const { title, slug, excerpt, body } = req.body;
    if (!title || !slug || !body) {
      return res.status(400).json({ error: 'Заполните заголовок, slug и текст' });
    }
    const coverUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const article = await prisma.article.create({
      data: {
        title,
        slug: slug.trim().toLowerCase().replace(/\s+/g, '-'),
        excerpt: excerpt || null,
        body,
        coverUrl,
      },
    });
    res.status(201).json(article);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Ошибка создания статьи' });
  }
});

adminRouter.delete('/:id', async (req, res) => {
  try {
    await prisma.article.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (e) {
    if (e.code === 'P2025') return res.status(404).json({ error: 'Статья не найдена' });
    console.error(e);
    res.status(500).json({ error: 'Ошибка удаления' });
  }
});

router.use('/admin', adminRouter);

export default router;
