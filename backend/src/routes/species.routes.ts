import { Router, Response } from 'express';
import { query, queryOne } from '../config/database';
import { sendSuccess, parsePagination, paginate } from '../utils/response';

const router = Router();

// Public species search - no authentication required
router.get('/', async (req: any, res: Response, next: any) => {
  try {
    const { keyword, family, page = 1, pageSize = 20 } = req.query;

    let whereClause = '1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (keyword) {
      whereClause += ` AND (common_name ILIKE $${paramIndex} OR scientific_name ILIKE $${paramIndex})`;
      params.push(`%${keyword}%`);
      paramIndex++;
    }

    if (family) {
      whereClause += ` AND family = $${paramIndex++}`;
      params.push(family);
    }

    const countResult = await queryOne<any>(
      `SELECT COUNT(*) as total FROM species WHERE ${whereClause}`,
      params
    );

    const species = await query<any>(`
      SELECT species_id, common_name, scientific_name, family, genre,
             icon_url, difficulty_level, default_settings
      FROM species
      WHERE ${whereClause}
      ORDER BY common_name ASC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, parseInt(pageSize as string), (parseInt(page as string) - 1) * parseInt(pageSize as string)]);

    const formattedSpecies = species.map((s: any) => ({
      speciesId: s.species_id,
      commonName: s.common_name,
      scientificName: s.scientific_name,
      family: s.family,
      genre: s.genre,
      iconUrl: s.icon_url,
      difficultyLevel: s.difficulty_level,
      defaultSettings: s.default_settings,
    }));

    sendSuccess(res, formattedSpecies, 'success', {
      pagination: paginate(parseInt(page as string), parseInt(pageSize as string), parseInt(countResult.total)),
    });
  } catch (error) {
    next(error);
  }
});

// Get species by ID - public
router.get('/:speciesId', async (req: any, res: Response, next: any) => {
  try {
    const { speciesId } = req.params;

    const species = await queryOne<any>(`
      SELECT species_id, common_name, scientific_name, family, genre,
             icon_url, difficulty_level, default_settings, origin,
             description, care_guide, common_problems, growth_stages
      FROM species
      WHERE species_id = $1
    `, [speciesId]);

    if (!species) {
      return res.status(404).json({
        code: 3000,
        message: 'Species not found',
        meta: { timestamp: new Date().toISOString() },
      });
    }

    sendSuccess(res, {
      speciesId: species.species_id,
      commonName: species.common_name,
      scientificName: species.scientific_name,
      family: species.family,
      genre: species.genre,
      iconUrl: species.icon_url,
      difficultyLevel: species.difficulty_level,
      defaultSettings: species.default_settings,
      origin: species.origin,
      description: species.description,
      careGuide: species.care_guide,
      commonProblems: species.common_problems,
      growthStages: species.growth_stages,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
