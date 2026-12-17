import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmployee,
  deleteEmployee,
  getAllowedPhotoExt,
  getEmployeeById,
  listEmployees,
  readEmployeePhoto,
  saveEmployeePhoto,
  updateEmployee,
} from '../src/lib/employee-store.js';

test('Validates allowed employee profile picture extensions', () => {
  assert.equal(getAllowedPhotoExt('avatar.PNG'), '.png');
  assert.equal(getAllowedPhotoExt('photo.jpg'), '.jpg');
  assert.equal(getAllowedPhotoExt('headshot.webp'), '.webp');
  assert.equal(getAllowedPhotoExt('doc.pdf'), null);
});

test('Creates, reads, updates, uploads photo, and deletes an employee record', async () => {
  const created = await createEmployee({
    firstName: 'Zaid',
    lastName: 'Nasser',
    email: 'zaid.nasser@example.com',
    phone: '+974 5500 1122',
    department: 'GIS & Mapping',
    jobTitle: 'GIS Engineer',
  });

  assert.ok(created.id.startsWith('EMP-'));
  assert.equal(created.email, 'zaid.nasser@example.com');

  const fetched = await getEmployeeById(created.id);
  assert.ok(fetched);
  assert.equal(fetched.firstName, 'Zaid');

  const updated = await updateEmployee(created.id, {
    jobTitle: 'Lead GIS Engineer',
    status: 'On Leave',
  });
  assert.ok(updated);
  assert.equal(updated.jobTitle, 'Lead GIS Engineer');
  assert.equal(updated.status, 'On Leave');

  const withPhoto = await saveEmployeePhoto(
    created.id,
    'avatar.png',
    Buffer.from([0x89, 0x50, 0x4e, 0x47])
  );
  assert.ok(withPhoto?.photoUrl?.includes(`/api/v1/employees/${created.id}/photo`));

  const photo = await readEmployeePhoto(created.id);
  assert.ok(photo);
  assert.equal(photo.contentType, 'image/png');

  const deleted = await deleteEmployee(created.id);
  assert.equal(deleted, true);

  const afterDelete = await listEmployees();
  assert.equal(afterDelete.some((e) => e.id === created.id), false);
});
