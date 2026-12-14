const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

let problem;
let queued;
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
    if (request === '../apis/problemAdminApi') return { fetchProblemDetails: async () => problem };
    if (request === '../producers/submissionQueueProducer') return async payload => { queued = payload; };
    return originalLoad.call(this, request, parent, isMain);
};
const SubmissionService = require('../src/services/submissionService');
Module._load = originalLoad;

test('stores userID, wraps code and queues without mutating the request', async () => {
    problem = { data: { codeStubs: [{ language: 'python', startSnippet: 'start', endSnippet: 'end' }], testCases: [{ input: '1', output: '2' }] } };
    let stored;
    const service = new SubmissionService({ createSubmission: async payload => { stored = payload; return { ...payload, _id: 'id1' }; } });
    const request = { userId: 'u1', problemId: 'p1', language: 'Python', code: 'answer' };
    await service.addSubmission(request);
    assert.equal(stored.userID, 'u1');
    assert.equal(stored.code, 'start\n\nanswer\n\nend');
    assert.equal(request.code, 'answer');
    assert.equal(queued.id1.userId, 'u1');
    assert.equal(queued.id1.inputCase, '1');
});

test('rejects invalid requests and missing upstream problem data', async () => {
    const service = new SubmissionService({ createSubmission: async () => { throw new Error('must not persist'); } });
    await assert.rejects(service.addSubmission({}), { statusCode: 400 });
    problem = undefined;
    const request = { userId: 'u', problemId: 'p', language: 'python', code: 'pass' };
    await assert.rejects(service.addSubmission(request), { statusCode: 502 });
    problem = { data: { codeStubs: [], testCases: [{ input: '', output: '' }] } };
    await assert.rejects(service.addSubmission(request), { statusCode: 400 });
});
