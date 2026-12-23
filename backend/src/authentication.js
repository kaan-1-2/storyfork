import { randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { rateLimit } from 'express-rate-limit';
import { Router } from 'express';
import { userRepository, privateUser } from './repositories/users.js';
import { authenticationService } from './services/authentication.js';
import { AppError, logUnexpected } from './middleware/errors.js';
import { authBody } from './middleware/auth-validation.js';
import { csrfProtection } from './middleware/csrf.js';

export const SESSION_LIFETIME = 7 * 24 * 60 * 60 * 1000;
const cookieName = 'storyfork.sid';

export function createAuthentication(pool, config, options = {}) {
  if (!config.sessionSecret || config.sessionSecret.length < 32)
    throw new Error('Authentication requires a valid session secret.');
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: config.nodeEnv === 'production',
  };
  const PgStore = connectPgSimple(session);
  const store = new PgStore({
    pool,
    tableName: 'sessions',
    schemaName: options.schemaName,
    createTableIfMissing: false,
    disableTouch: true,
    pruneSessionInterval: config.nodeEnv === 'test' ? false : 900,
    errorLog: () => console.error('Session-store maintenance failed.'),
  });
  store.on('error', () => console.error('Session-store operation failed.'));
  const sessionHandler = session({
    name: cookieName,
    secret: config.sessionSecret,
    store,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: { ...cookieOptions, maxAge: SESSION_LIFETIME },
  });
  const users = userRepository(pool);
  const service = authenticationService(pool);
  const csrf = csrfProtection(config.publicOrigin);
  const unavailable = () =>
    new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable.');
  const middleware = [
    (_req, res, next) => {
      res.set('Cache-Control', 'no-store');
      next();
    },
    (req, res, next) =>
      sessionHandler(req, res, (error) => next(error ? unavailable() : undefined)),
    async (req, res, next) => {
      req.user = null;
      try {
        if (
          (req.session.userId || req.session.csrfToken) &&
          (!Number.isFinite(req.session.absoluteExpiresAt) ||
            req.session.absoluteExpiresAt <= Date.now())
        ) {
          await promisify(req.session.regenerate.bind(req.session))();
          res.clearCookie(cookieName, cookieOptions);
        }
        if (req.session.userId) {
          const row = await users.findById(req.session.userId);
          if (row) req.user = privateUser(row);
          else {
            await promisify(req.session.regenerate.bind(req.session))();
            res.clearCookie(cookieName, cookieOptions);
          }
        }
        next();
      } catch {
        next(unavailable());
      }
    },
  ];

  function initializeSession(req, user = null) {
    req.session.csrfToken = randomBytes(32).toString('hex');
    req.session.absoluteExpiresAt = Date.now() + SESSION_LIFETIME;
    req.session.cookie.expires = new Date(req.session.absoluteExpiresAt);
    if (user) req.session.userId = user.id;
  }
  async function save(req) {
    await promisify(req.session.save.bind(req.session))();
  }
  async function establish(req, res, user, status) {
    await promisify(req.session.regenerate.bind(req.session))();
    initializeSession(req, user);
    await save(req);
    res.status(status).json({ data: { user, csrfToken: req.session.csrfToken } });
  }
  const router = Router();
  const limits = {
    session: { limit: 60, windowMs: 60000 },
    // A whole classroom can share one address, so the limits leave room for it.
    login: { limit: 30, windowMs: 15 * 60000 },
    register: { limit: 40, windowMs: 60 * 60000 },
    ...options.limits,
  };
  function limiter(key) {
    return rateLimit({
      ...limits[key],
      skipSuccessfulRequests: key === 'login',
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      validate: { xForwardedForHeader: false },
      handler: (_req, _res, next) =>
        next(
          new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please wait before trying again.'),
        ),
    });
  }
  function anonymousOnly(req, _res, next) {
    if (req.user)
      return next(new AppError(409, 'ALREADY_AUTHENTICATED', 'You are already signed in.'));
    next();
  }
  function action(handler) {
    return async (req, res, next) => {
      try {
        await handler(req, res);
      } catch (error) {
        if (error instanceof AppError) return next(error);
        logUnexpected(error, res.locals.requestId);
        next(unavailable());
      }
    };
  }
  router.get(
    '/session',
    limiter('session'),
    action(async (req, res) => {
      if (!req.session.csrfToken) {
        initializeSession(req);
        await save(req);
      }
      res.json({ data: { user: req.user, csrfToken: req.session.csrfToken } });
    }),
  );
  router.post(
    '/register',
    csrf,
    anonymousOnly,
    limiter('register'),
    authBody('register'),
    action(async (req, res) => establish(req, res, await service.register(req.validatedBody), 201)),
  );
  router.post(
    '/login',
    csrf,
    anonymousOnly,
    limiter('login'),
    authBody('login'),
    action(async (req, res) => establish(req, res, await service.login(req.validatedBody), 200)),
  );
  router.post(
    '/logout',
    csrf,
    action(async (req, res) => {
      if (req.body !== undefined)
        throw new AppError(400, 'VALIDATION_ERROR', 'Logout does not accept a request body.');
      await promisify(req.session.destroy.bind(req.session))();
      res.clearCookie(cookieName, cookieOptions).status(204).end();
    }),
  );
  return { middleware, router, csrf, close: () => store.close() };
}
