export const notFound = (_req, res) => res.status(404).json({ error: 'Not found' });

export const onError = (err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server' : err.message });
};
