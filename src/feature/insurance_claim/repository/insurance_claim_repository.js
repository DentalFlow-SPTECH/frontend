import { claimPayload, eventPayload } from '../model/insurance_claim_model.js';

export function createInsuranceClaimRepository({ api }) {
    const claims = api.insuranceClaim;
    return {
        list: params => claims.list(params),
        eligible: params => claims.eligible(params),
        summary: params => claims.summary(params),
        get: id => claims.get(id),
        create: (visitId, form) => claims.create({ visitId, details: claimPayload(form) }),
        update: (id, version, form) => claims.update(id, { version, details: claimPayload(form) }),
        record: (id, version, action, form) => claims.event(id, { version, action, ...eventPayload(form) }),
    };
}
