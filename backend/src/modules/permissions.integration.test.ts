import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../index';
import prisma from '../infrastructure/prisma/prisma-client';
import { Role } from '../types/domain';
import { addMembership, createIsolatedTenant } from '../test/tenant';

const runId = `${Date.now()}${Math.random().toString(16).slice(2, 6)}`;
const password = 'Permissions1234!';
type Flag = 'canManageClients' | 'canManageExercises' | 'canManageRoutines' | 'canManagePlans';
const FLAGS: Flag[] = ['canManageClients', 'canManageExercises', 'canManageRoutines', 'canManagePlans'];

let tenantId: string;
let adminToken: string;
let trainerId: string;
const tokens = {} as Record<Flag | 'none', string>;
let clientId: string;
let exerciseId: string;

async function createStaff(key: string, role: Role, flags: Partial<Record<Flag, boolean>> = {}) {
  const email = `perm-${key}-${runId}@gym.com`;
  const user = await prisma.user.create({
    data: { name: `Perm ${key}`, email, passwordHash: await bcrypt.hash(password, 10), role, active: true },
  });
  await addMembership(user.id, tenantId, role);
  await prisma.userTenantMembership.update({ where: { userId_tenantId: { userId: user.id, tenantId } }, data: flags });
  const { body } = await request(app).post('/auth/login').send({ email, password }).expect(200);
  return { id: user.id, token: body.token as string };
}

const as = (token: string) => ({ Authorization: `Bearer ${token}` });
const clientBody = (n: string) => ({ firstName: 'Perm', lastName: `${n} ${runId}`, birthDate: '1990-01-01' });
const exerciseBody = (n: string) => ({ name: `Perm ${n} ${runId}`, category: 'strength', defaultUnit: 'kg' });

beforeAll(async () => {
  tenantId = await createIsolatedTenant(`perm${runId}`);
  adminToken = (await createStaff('admin', Role.ADMIN)).token;
  const none = await createStaff('none', Role.TRAINER);
  trainerId = none.id;
  tokens.none = none.token;
  for (const flag of FLAGS) tokens[flag] = (await createStaff(flag, Role.TRAINER, { [flag]: true })).token;
  clientId = (await request(app).post('/clients').set(as(adminToken)).send(clientBody('seed')).expect(201)).body.id;
  exerciseId = (await request(app).post('/exercises').set(as(adminToken)).send(exerciseBody('seed')).expect(201)).body.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('role x permission matrix on clients and exercises', () => {
  const cases: Array<{ label: string; needs: Flag; call: (token: string) => request.Test }> = [
    { label: 'POST /clients', needs: 'canManageClients', call: (t) => request(app).post('/clients').set(as(t)).send(clientBody('new')) },
    { label: 'PUT /clients/:id', needs: 'canManageClients', call: (t) => request(app).put(`/clients/${clientId}`).set(as(t)).send({ notes: 'ok' }) },
    { label: 'POST /exercises', needs: 'canManageExercises', call: (t) => request(app).post('/exercises').set(as(t)).send(exerciseBody('new')) },
    { label: 'PUT /exercises/:id', needs: 'canManageExercises', call: (t) => request(app).put(`/exercises/${exerciseId}`).set(as(t)).send({ description: 'ok' }) },
  ];

  for (const { label, needs, call } of cases) {
    it(`${label} is allowed for admin and only for the ${needs} trainer`, async () => {
      expect([200, 201]).toContain((await call(adminToken)).status);
      for (const holder of [...FLAGS, 'none'] as const) {
        const { status } = await call(tokens[holder]);
        if (holder === needs) expect([200, 201]).toContain(status);
        else expect(status).toBe(403);
      }
      await call('invalid').expect(401);
    });
  }

  it('keeps status, export, anonymize and library admin-only even with every permission', async () => {
    const { token } = await createStaff('all', Role.TRAINER, {
      canManageClients: true, canManageExercises: true, canManageRoutines: true, canManagePlans: true,
    });
    await request(app).patch(`/clients/${clientId}/status`).set(as(token)).send({ status: 'INACTIVE' }).expect(403);
    await request(app).get(`/clients/${clientId}/export`).set(as(token)).expect(403);
    await request(app).post(`/clients/${clientId}/anonymize`).set(as(token)).expect(403);
    await request(app).patch(`/exercises/${exerciseId}/status`).set(as(token)).send({ status: 'INACTIVE' }).expect(403);
    await request(app).get('/exercises/library').set(as(token)).expect(403);
    await request(app).post('/exercises/library/import').set(as(token)).send({ slugs: [] }).expect(403);
  });

  it('keeps reads open to every trainer', async () => {
    await request(app).get('/clients').set(as(tokens.none)).expect(200);
    await request(app).get('/exercises').set(as(tokens.none)).expect(200);
  });
});

describe('role x permission matrix on routines and plans', () => {
  it('routines need canManageRoutines and plans need canManagePlans', async () => {
    const template = (token: string) => request(app).post('/routines').set(as(token)).send({ name: `R ${runId}`, exercises: [{ exerciseId }] });
    const program = (token: string, templateId: string) => request(app).post('/routine-programs').set(as(token)).send({ name: `P ${runId}`, templateIds: [templateId] });
    const plan = (token: string, templateId: string) => request(app).put(`/clients/${clientId}/routine-plan`).set(as(token)).send({ name: 'Plan', templateIds: [templateId] });

    const templateId = (await template(tokens.canManageRoutines).expect(201)).body.id as string;
    await template(tokens.canManagePlans).expect(403);
    await template(tokens.none).expect(403);

    await program(tokens.canManagePlans, templateId).expect(201);
    await plan(tokens.canManagePlans, templateId).expect(200);
    for (const holder of ['canManageRoutines', 'canManageClients', 'canManageExercises', 'none'] as const) {
      await program(tokens[holder], templateId).expect(403);
      await plan(tokens[holder], templateId).expect(403);
    }
  });
});

describe('effective flags in /auth/me and /trainers', () => {
  it('exposes the four flags, always true for admin', async () => {
    const admin = await request(app).get('/auth/me').set(as(adminToken)).expect(200);
    for (const flag of FLAGS) expect(admin.body[flag]).toBe(true);
    const trainer = await request(app).get('/auth/me').set(as(tokens.canManageClients)).expect(200);
    expect(FLAGS.map((flag) => trainer.body[flag])).toEqual([true, false, false, false]);

    const staff = await request(app).get('/trainers').set(as(adminToken)).expect(200);
    const row = (staff.body as Array<Record<string, unknown>>).find((member) => member.id === trainerId);
    expect(FLAGS.map((flag) => row?.[flag])).toEqual([false, false, false, false]);
  });

  it('applies a permission change from the admin immediately', async () => {
    await request(app).post('/clients').set(as(tokens.none)).send(clientBody('late')).expect(403);
    const { body } = await request(app).patch(`/trainers/${trainerId}/access`).set(as(adminToken))
      .send({ canManageClients: true, canManagePlans: true }).expect(200);
    expect(body).toMatchObject({ canManageClients: true, canManageExercises: false, canManageRoutines: false, canManagePlans: true });
    await request(app).post('/clients').set(as(tokens.none)).send(clientBody('late')).expect(201);
    await request(app).patch(`/trainers/${trainerId}/access`).set(as(adminToken)).send({ canManageClients: false }).expect(200);
    await request(app).post('/clients').set(as(tokens.none)).send(clientBody('later')).expect(403);
    await request(app).patch(`/trainers/${trainerId}/access`).set(as(tokens.none)).send({ canManageClients: true }).expect(403);
    await request(app).patch(`/trainers/${trainerId}/access`).set(as(adminToken)).send({ canManageClients: 'yes' }).expect(400);
  });
});
