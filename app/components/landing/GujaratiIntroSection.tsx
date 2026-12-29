import { STORE } from "@/app/data/storeConfig";
import styles from "./GujaratiIntroSection.module.css";

/**
 * Owner-approved Gujarati intro section rendered on the homepage.
 */
export default function GujaratiIntroSection() {
    if (!STORE.gujaratiIntro.enabled) {
        return null;
    }

    return (
        <section
            lang="gu"
            className={styles.section}
            aria-labelledby="gujarati-intro-heading"
        >
            <div className={styles.card}>
                <h2 id="gujarati-intro-heading" className={styles.heading}>
                    {STORE.gujaratiIntro.heading}
                </h2>
                <p className={styles.copy}>{STORE.gujaratiIntro.paragraphOne}</p>
                <p className={styles.copy}>{STORE.gujaratiIntro.paragraphTwo}</p>
            </div>
        </section>
    );
}
