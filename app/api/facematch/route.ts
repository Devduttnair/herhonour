// Face-match / deepfake-detection integration point (honest stub).
//
// POST — always answers 503. Face matching against the public web
// needs a real image-search / face-match API key, and no provider is
// chosen yet. Even when FACE_MATCH_API_KEY is set, this route still
// answers 503 with reason "provider_not_implemented": no provider
// client exists, so no check ever runs and no result is ever claimed.
// This route never accepts or stores an image: the verified-face
// photo/video stays on the user's device (see the Hash Vault), and
// only a fingerprint (SHA-256 hash) is stored. Do not wire a provider
// here until Devdutt has chosen one and supplied its key — see
// TODO-PAYMENTS-BACKEND.md.
export async function POST(_req: Request) {
  if (!process.env.FACE_MATCH_API_KEY) {
    return Response.json(
      {
        error: "Face-match / deepfake detection is not connected yet. It needs a real image-search / face-match API key.",
        needed: "FACE_MATCH_API_KEY",
        provider: "not chosen",
      },
      { status: 503 },
    );
  }
  return Response.json(
    {
      error: "Face-match / deepfake detection is not connected yet. It needs a real image-search / face-match API key.",
      needed: "FACE_MATCH_API_KEY",
      provider: "not chosen",
      reason: "provider_not_implemented",
    },
    { status: 503 },
  );
}
