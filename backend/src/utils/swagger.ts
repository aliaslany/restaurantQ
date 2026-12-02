import type { Express } from 'express';
import swaggerUi from 'swagger-ui-express';

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'FoodCheck Quality-Based Service Suggestion API',
    version: '2.0.0',
    description:
      'Master Thesis Platform (Ali Aslani Katooli, AUT) implementing SERVQUAL/DINESERV + FAMM + Cultural Gap-5 scoring, Spiral evaluation waves, Bayesian shrinkage, and personalized multi-criteria recommendation.',
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'Health check', responses: { '200': { description: 'OK' } } },
    },
    '/auth/login': {
      post: { summary: 'Authenticate user and issue JWT', responses: { '200': { description: 'JWT + User' } } },
    },
    '/auth/register': {
      post: { summary: 'Register customer or owner account', responses: { '201': { description: 'Created' } } },
    },
    '/domains/{slug}/meta': {
      get: { summary: 'Get domain config, categories, quality dimensions, and spiral waves', responses: { '200': { description: 'Metadata' } } },
    },
    '/venues/suggest': {
      post: {
        summary: 'Personalized quality-based suggestion & hybrid search ranking',
        responses: { '200': { description: 'Ranked venues with match scores & explanations' } },
      },
    },
    '/venues/{id}': {
      get: { summary: 'Get venue dossier with Gap-5 dimension breakdown, wave trends, advisor & comments', responses: { '200': { description: 'Venue Detail' } } },
    },
    '/evaluations': {
      post: {
        summary: 'Submit SERVQUAL/DINESERV Expectation/Perception evaluation',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Submitted' } },
      },
    },
    '/admin/calibration': {
      patch: {
        summary: 'Calibrate expert/customer weights, spiral decay, and Bayesian parameters',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Recalculated domain snapshots' } },
      },
    },
  },
};

export function setupSwagger(app: Express): void {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
}
