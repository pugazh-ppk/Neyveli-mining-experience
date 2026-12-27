import { Router } from 'express';

export function apiRoutes(repository) {
  const api = Router();
  const send = find => async (req, res) => {
    const result = await find(req);
    if (!result) return res.status(404).json({ error: 'Not found' });
    res.set('Cache-Control', 'public, max-age=300').json(result);
  };
  api.get('/health', (_req, res) => res.json({ status: 'ok' }));
  api.get('/mines', send(() => repository.mines()));
  api.get('/mines/:id', send(req => repository.mine(req.params.id)));
  api.get('/machinery', send(() => repository.machinery()));
  api.get('/machinery/:id', send(req => repository.machine(req.params.id)));
  api.get('/mining-process', send(() => repository.process()));
  api.get('/statistics', send(() => repository.statistics()));
  api.get('/gallery', send(req => repository.gallery(typeof req.query.subject === 'string' ? req.query.subject : undefined)));
  return api;
}
