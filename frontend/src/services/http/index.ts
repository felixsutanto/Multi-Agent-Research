import { conductResearch } from './research';

export { HttpError } from './errors';

// One entry point for every API call, so components read as
// httpService.conductResearch(...) and never build URLs themselves.
export const httpService = {
  conductResearch,
};
