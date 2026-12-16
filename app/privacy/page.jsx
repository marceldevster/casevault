import LegalLayout from "@/components/legal/LegalLayout"

export const metadata = { title: "Privacy Policy" }

export default function PrivacyPage() {
    return (
        <LegalLayout title="Privacy Policy" updated="December 10, 2026">
            <p>
                This page explains what information CaseVault collects, why, and what
                choices you have.
            </p>

            <h2>1. What we collect</h2>
            <ul>
                <li><strong>Account details:</strong> your email address, username, display name and profile photo (a picture you upload, or the one from your Google account).</li>
                <li><strong>What you post and do:</strong> cases, photos, comments, likes and saved cases.</li>
                <li><strong>Messages you send us:</strong> your name, email address and message from the contact form, and any reports you send.</li>
                <li><strong>Technical information:</strong> your IP address is used briefly, in scrambled form, to limit spam on the contact form. Our hosting provider also keeps standard server logs.</li>
            </ul>

            <h2>2. How we use it</h2>
            <p>
                To run your account, show your content, keep the site safe, answer your
                messages and reports, and send account emails such as a password reset.
                We don't sell your information, and we don't show ads.
            </p>

            <h2>3. Who can see what</h2>
            <ul>
                <li><strong>Public:</strong> your cases, photos, comments, display name and profile photo. Posts marked anonymous show no name or photo to readers, but your account stays linked to them (see our Terms).</li>
                <li><strong>Private:</strong> your email address, and which cases you liked or saved.</li>
            </ul>

            <h2>4. Services we use</h2>
            <p>These providers handle data for us:</p>
            <ul>
                <li>Google Firebase: sign-in, and the database that stores accounts and content.</li>
                <li>Vercel: hosting the website.</li>
                <li>Cloudinary: storing profile and case photos.</li>
                <li>Resend: delivering messages from the contact form to us.</li>
                <li>DiceBear: drawing default profile pictures. Your username is included in the link to the picture.</li>
            </ul>
            <p>
                Some of these providers process data in other countries. Each has its own
                privacy policy.
            </p>

            <h2>5. Information stored on your device</h2>
            <p>
                We store a sign-in session, your theme choice (light, dark or system), and
                a draft of a case you're writing, so they're there when you return. We
                don't use advertising or tracking cookies.
            </p>

            <h2>6. How long we keep it</h2>
            <p>
                We keep your account and content until you delete them or ask us to
                delete your account. Contact messages and reports are kept for as long as
                we need to deal with them. Photos you uploaded can take longer to be removed from our image storage.
            </p>

            <h2>7. Your choices</h2>
            <p>
                You can edit or delete your cases and comments, change your name and photo, and delete your whole account from your profile (Edit profile, then Delete account). You can ask to see, correct or delete your
                information, or to close your account, by emailing us. We'll respond as
                soon as we reasonably can.
            </p>

            <h2>8. Children</h2>
            <p>
                CaseVault is not meant for children under 16. If you think a child has
                created an account, email us and we'll remove it.
            </p>

            <h2>9. Changes</h2>
            <p>
                We may update this policy and will change the date above when we do.
            </p>

            <h2>10. Contact</h2>
            <p>
                Privacy questions: <a href="mailto:casevaultinfo@gmail.com">casevaultinfo@gmail.com</a>.
            </p>
        </LegalLayout>
    )
}