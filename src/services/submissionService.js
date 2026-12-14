const { fetchProblemDetails } = require('../apis/problemAdminApi');
const SubmissionProducer = require('../producers/submissionQueueProducer');
class SubmissionService {
    constructor(submissionRepository) {
        // inject here
        this.submissionRepository = submissionRepository;
    }

    async pingCheck() {
        return 'pong'
    }

    async addSubmission(submissionPayload) {
        if (!submissionPayload || typeof submissionPayload !== 'object' ||
            !['problemId', 'language', 'code'].every(key => typeof submissionPayload[key] === 'string' && submissionPayload[key].trim()) ||
            typeof (submissionPayload.userId ?? submissionPayload.userID) !== 'string' ||
            !(submissionPayload.userId ?? submissionPayload.userID).trim()) {
            const error = new Error('problemId, userId, language and code are required');
            error.statusCode = 400;
            throw error;
        }
        // Hit the problem admin service and fetch the problem details
        const problemId = submissionPayload.problemId;
        const userId = submissionPayload.userId ?? submissionPayload.userID;

        const problemAdminApiResponse = await fetchProblemDetails(problemId);

        if(!problemAdminApiResponse) {
            const error = new Error('Unable to retrieve problem details');
            error.statusCode = 502;
            throw error;
        }

        const problem = problemAdminApiResponse.data;
        if (!problem || !Array.isArray(problem.codeStubs) || !Array.isArray(problem.testCases) || !problem.testCases[0]) {
            const error = new Error('Problem details are incomplete');
            error.statusCode = 502;
            throw error;
        }
        const languageCodeStub = problem.codeStubs.find(codeStub => typeof codeStub.language === 'string' && codeStub.language.toLowerCase() === submissionPayload.language.toLowerCase());
        if (!languageCodeStub || typeof languageCodeStub.startSnippet !== 'string' || typeof languageCodeStub.endSnippet !== 'string') {
            const error = new Error('Unsupported language');
            error.statusCode = 400;
            throw error;
        }

        const payload = { ...submissionPayload, userID: userId, code: languageCodeStub.startSnippet + "\n\n" + submissionPayload.code + "\n\n" + languageCodeStub.endSnippet };
        const submission = await this.submissionRepository.createSubmission(payload);
        if(!submission) {
            // TODO: Add error handling here
            throw new Error('Failed to create a submission');
        }
        const response = await SubmissionProducer({
            [submission._id]: {
                code: submission.code,
                language: submission.language,
                inputCase: problemAdminApiResponse.data.testCases[0].input,
                outputCase: problemAdminApiResponse.data.testCases[0].output,
                userId,
                submissionId: submission._id

            }
        });
        // TODO: Add handling of all testcases here .
        return {queueResponse: response, submission};
    }
}

module.exports = SubmissionService
