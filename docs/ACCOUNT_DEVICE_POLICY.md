# Account device policy

Ordinary users and moderators bind to the first browser that completes a verified
password or Clerk sign-in. A server-generated, HttpOnly/Secure/SameSite=Lax device
cookie is required with every session. Both session and device credentials are
stored only as hashes. Device claims and session issuance are transactional;
concurrent first sign-ins cannot authorize two devices. Client role claims, IP
addresses and browser fingerprints do not authorize or exempt a device.

ADMIN and SUPER_ADMIN roles are checked from the database and remain unrestricted,
including their existing sessions. Ordinary sessions created before this policy
must sign in once again; existing profiles, purchases and learning data remain.
Logout removes the session but deliberately retains the device binding.

Admin → Users → “Төхөөрөмж солих” revokes that user's sessions and clears the binding
atomically, with an audit record. The next verified sign-in claims the replacement.
Users cannot reset their own device, and admins cannot accidentally apply this
action to unrestricted admin accounts.

This is a browser credential policy, not hardware identification. Clearing cookies,
using a different browser, or switching between the unrelated Render and Netlify
hostnames requires an admin reset. Exported/copied browser profiles containing all
credentials cannot be distinguished from the original hardware by a website.
Use one site address consistently for ordinary accounts. No fingerprint analytics
or additional personal identifiers are collected.

Schema additions are idempotent account_devices and session_devices tables. Browser
tests run the actual compiled auth handlers against a disposable local database;
they never create accounts or alter roles in the production database.
