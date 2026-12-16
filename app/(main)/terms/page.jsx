import LegalLayout from "@/components/legal/LegalLayout"

export const metadata = { title: "Terms of Use" }

export default function TermsPage() {
    return (
        <LegalLayout title="Terms of Use" updated="December 10, 2026">
            <p>
                These terms apply when you use CaseVault, a website where people share and
                read real-world cases. By creating an account or using the site, you agree
                to them. If you don't agree, please don't use CaseVault.
            </p>

            <h2>1. Your account</h2>
            <p>
                You must be at least 16 years old, or have a parent or guardian's
                permission. Give accurate information, keep your password private, and
                tell us if you think someone else is using your account. You're
                responsible for what happens under your account.
            </p>

            <h2>2. Your content</h2>
            <p>
                You own what you post (cases, photos and comments). By posting, you give
                CaseVault permission to store it and show it on the site and in previews
                of the site, such as a shared link. This permission ends when you delete
                the content or your account, except for copies that other people have
                already seen or shared.
            </p>

            <h2>3. What you must not post</h2>
            <ul>
                <li>Harassment, threats, or hate directed at a person or group.</li>
                <li>Private information about other people, such as phone numbers, home addresses, ID numbers or private photos.</li>
                <li>Statements you know are false, or accusations of a crime presented as proven fact.</li>
                <li>Sexual content, or graphic violence that identifies real victims.</li>
                <li>Spam, scams, advertising, or anything illegal.</li>
                <li>Content that belongs to someone else, unless you have the right to share it.</li>
            </ul>

            <h2>4. Writing about real situations</h2>
            <p>
                Many cases describe real events. Stick to what you know happened, describe
                it fairly, and leave out names and details of private people who haven't
                agreed to be identified. You are responsible for what you write.
            </p>

            <h2>5. Anonymous posts</h2>
            <p>
                Posting anonymously hides your name and photo from readers. Your account
                stays linked to the case, so that you can edit or delete it, and so that
                we can act on reports of abuse. Anonymous posts follow the same rules.
            </p>

            <h2>6. Reports and removal</h2>
            <p>
                You can report a case or comment from the menu on it. We may remove
                content, or suspend or close an account, if it breaks these terms or puts
                others at risk. We don't promise to review every report, and we may keep
                a copy of removed content where the law or safety requires it.
            </p>

            <h2>7. Ending your account</h2>
            <p>
                You can stop using CaseVault at any time. To delete your account, open your
                profile, choose Edit profile, then Delete account. This deletes your cases,
                comments, likes and saved cases. You can also ask us by email at{" "}
                <a href="mailto:casevaultinfo@gmail.com">casevaultinfo@gmail.com</a>.
            </p>

            <h2>8. No professional advice</h2>
            <p>
                Cases and comments are written by users. They are not legal, medical,
                financial or other professional advice. Don't rely on them in place of
                advice from a qualified person.
            </p>

            <h2>9. Our responsibility</h2>
            <p>
                CaseVault is provided as it is, and we can't promise it will always be
                available or free of errors. To the extent the law allows, we aren't
                responsible for content posted by users or for losses caused by using
                the site. Nothing here limits rights you have under the law that cannot
                be limited.
            </p>

            <h2>10. Changes and law</h2>
            <p>
                We may update these terms. If the changes are important, we'll say so on
                the site. Continuing to use CaseVault after a change means you accept it.
                These terms are governed by the laws of the Federal Republic of Nigeria.
            </p>

            <h2>11. Contact</h2>
            <p>
                Questions about these terms: <a href="mailto:casevaultinfo@gmail.com">casevaultinfo@gmail.com</a>.
            </p>
        </LegalLayout>
    )
}