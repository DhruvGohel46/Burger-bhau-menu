import Link from "next/link";
import PureVegStamp from "@/app/components/PureVegStamp";
import LandingFooter from "@/app/components/landing/LandingFooter";
import styles from "@/app/components/AuthCard.module.css";

export default function NotFound() {
    return (
        <div className={styles.page}>
            <header className={styles.topBar}>
                <div className={styles.topBarInner}>
                    <Link href="/" className={styles.brandLink}>
                        <img
                            src="/BURGER-BHAU-logo.webp"
                            alt="Burger Bhau Kothariya"
                            width={32}
                            height={32}
                            className={styles.brandImg}
                        />
                        <span className={styles.brandText}>
                            Burger <span className={styles.brandAccent}>Bhau</span>
                        </span>
                    </Link>

                    <div className={styles.topNavLinks}>
                        <Link href="/menu/" className={styles.navLink}>
                            Menu
                        </Link>
                    </div>
                </div>
            </header>

            <main className={styles.centerMain}>
                <div className={styles.card}>
                    <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />
                    <div className={styles.cardFrame}>
                        <div className={styles.stampWrap}>
                            <PureVegStamp variant="compact" />
                        </div>
                        <h1 className={styles.cardTitle}>404 — Page not found</h1>
                        <p className={styles.cardSubtitle}>
                            The page you are looking for is not on our counter menu or may have moved.
                        </p>
                    </div>

                    <div className={`${styles.actionsStack} ${styles.actionsRow}`}>
                        <Link href="/menu/" className={styles.primaryBtn}>
                            Browse Menu
                        </Link>
                        <Link href="/" className={styles.secondaryBtn}>
                            Return Home
                        </Link>
                    </div>
                </div>
            </main>
            <LandingFooter />
        </div>
    );
}
