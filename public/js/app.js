(() => {
  const translations = {
    en: {
      signIn: "Sign in",
      createAccount: "Create account",
      welcomeBack: "Welcome back",
      signInPrompt: "Sign in to see the community board.",
      email: "Email address",
      password: "Password",
      joinBoard: "Join the board",
      signupPrompt: "New accounts need teacher approval before board access.",
      displayName: "Display name",
      passwordHint: "8 characters or more",
      signOut: "Sign out",
      pendingTitle: "Waiting for approval",
      pendingText: "Your account is registered, but a teacher needs to approve it before you can read or post.",
      disabledTitle: "Account disabled",
      disabledText: "This account cannot access the board. Please contact your teacher.",
      checkApproval: "Check approval",
      community: "Our community",
      boardTitle: "Shared board",
      boardSubtitle: "A thoughtful note can make someone’s day.",
      refresh: "Refresh",
      teacherTools: "Teacher tools",
      approvals: "Account approvals",
      refreshList: "Refresh list",
      addBoard: "Add to the board",
      composerTitle: "What would you like to share?",
      postPlaceholder: "Write a kind note, a question, or something you noticed…",
      audienceHint: "Shared with approved members",
      postButton: "Post message",
      recent: "Recent messages",
      allMessages: "All messages",
      myMessages: "My Messages",
      signInRequired: "Sign in is required.",
      approvalPending: "Your account is waiting for administrator approval.",
      unexpected: "Something went wrong. Please try again.",
      tagline: "local voices, shared kindly",
      introEyebrow: "A small community board",
      introTitle: "Good conversations<br>start close to home.",
      introCopy: "A shared space for our approved classroom community. Read, post, and share only what feels comfortable.",
      introPrivate: "Private to approved members",
      pendingEyebrow: "Almost there",
      locationSummary: "Add an approximate area (optional)",
      locationHelp: "Type a broad area yourself, such as a town or neighborhood. Don’t enter an address or exact location.",
      locationLabel: "Approximate area",
      messageLabel: "Your message",
      footerPrivacy: "Share kindly. Keep personal details private.",
      delete: "Delete",
      deleteConfirm: "Delete this message? This cannot be undone.",
      emptyPosts: "No messages yet. Add the first kind note to the board.",
      emptyMine: "You have not posted a message yet.",
      posted: "Your message has been posted.",
      noAccounts: "No accounts are available.",
      approve: "Approve",
      disable: "Disable",
      reenable: "Re-enable",
      pendingStatus: "Pending",
    },
    ja: {
      signIn: "ログイン",
      createAccount: "アカウント作成",
      welcomeBack: "おかえりなさい",
      signInPrompt: "ログインして掲示板を見ましょう。",
      email: "メールアドレス",
      password: "パスワード",
      joinBoard: "掲示板に参加",
      signupPrompt: "新しいアカウントは、先生の承認後に掲示板を利用できます。",
      displayName: "表示名",
      passwordHint: "8文字以上",
      signOut: "ログアウト",
      pendingTitle: "承認待ち",
      pendingText: "アカウントは登録されました。閲覧や投稿の前に先生の承認が必要です。",
      disabledTitle: "アカウントは停止されています",
      disabledText: "このアカウントでは掲示板を利用できません。先生にお問い合わせください。",
      checkApproval: "承認状況を確認",
      community: "みんなのコミュニティ",
      boardTitle: "共有掲示板",
      boardSubtitle: "思いやりのある一言が、誰かの一日を明るくします。",
      refresh: "更新",
      teacherTools: "先生の機能",
      approvals: "アカウント承認",
      refreshList: "一覧を更新",
      addBoard: "掲示板に投稿",
      composerTitle: "何を共有しますか？",
      postPlaceholder: "やさしいメッセージや質問、気づいたことを書いてみましょう…",
      audienceHint: "承認されたメンバーに共有されます",
      postButton: "投稿する",
      recent: "最近の投稿",
      allMessages: "すべての投稿",
      myMessages: "自分の投稿",
      signInRequired: "ログインしてください。",
      approvalPending: "アカウントは管理者の承認待ちです。",
      unexpected: "エラーが発生しました。もう一度お試しください。",
      tagline: "やさしくつながる地域の声",
      introEyebrow: "小さなコミュニティ掲示板",
      introTitle: "身近な場所から、<br>会話をはじめよう。",
      introCopy: "承認されたクラスのメンバーが安心して共有できる場所です。無理のない範囲で読み、投稿しましょう。",
      introPrivate: "承認されたメンバー限定",
      pendingEyebrow: "もう少しです",
      locationSummary: "おおよその地域を追加（任意）",
      locationHelp: "市区町村や地域名など、大まかな場所を入力してください。住所や正確な場所は入力しないでください。",
      locationLabel: "おおよその地域",
      messageLabel: "メッセージ",
      footerPrivacy: "思いやりをもって共有し、個人情報は守りましょう。",
      delete: "削除",
      deleteConfirm: "このメッセージを削除しますか？元に戻せません。",
      emptyPosts: "まだ投稿はありません。最初のメッセージを書いてみましょう。",
      emptyMine: "自分の投稿はまだありません。",
      posted: "メッセージを投稿しました。",
      noAccounts: "アカウントはありません。",
      approve: "承認",
      disable: "停止",
      reenable: "再開",
      pendingStatus: "承認待ち",
    },
  };

  function setLanguage(language) {
    const selected = language === "ja" ? "ja" : "en";
    localStorage.setItem("ohanasikagawa-language", selected);
    document.documentElement.lang = selected;
    const t = translations[selected];
    document.getElementById("brand-tagline").textContent = t.tagline;
    document.getElementById("intro-eyebrow").textContent = t.introEyebrow;
    document.getElementById("intro-title").innerHTML = t.introTitle;
    document.getElementById("intro-copy").textContent = t.introCopy;
    document.getElementById("intro-private").textContent = t.introPrivate;
    document.getElementById("signin-tab").textContent = t.signIn;
    document.getElementById("signup-tab").textContent = t.createAccount;
    document.querySelector("#signin-form h2").textContent = t.welcomeBack;
    document.querySelector("#signin-form .muted").textContent = t.signInPrompt;
    document.querySelector('label[for="signin-email"]').textContent = t.email;
    document.querySelector('label[for="signin-password"]').textContent = t.password;
    document.querySelector("#signin-form button[type=submit]").textContent = t.signIn;
    document.querySelector("#signup-form h2").textContent = t.joinBoard;
    document.querySelector("#signup-form .muted").textContent = t.signupPrompt;
    document.querySelector('label[for="signup-name"]').textContent = t.displayName;
    document.querySelector('label[for="signup-email"]').textContent = t.email;
    document.querySelector('label[for="signup-password"]').childNodes[0].textContent = `${t.password} `;
    document.querySelector("#signup-form .field-hint").textContent = t.passwordHint;
    document.querySelector("#signup-form button[type=submit]").textContent = t.createAccount;
    document.getElementById("signout-button").textContent = t.signOut;
    document.querySelector("#pending-view h1").textContent = t.pendingTitle;
    document.querySelector("#pending-view p:not(.eyebrow)").textContent = t.pendingText;
    document.getElementById("pending-refresh").textContent = t.checkApproval;
    document.getElementById("pending-eyebrow").textContent = t.pendingEyebrow;
    document.querySelector(".board-heading .eyebrow").textContent = t.community;
    document.querySelector(".board-heading h1").textContent = t.boardTitle;
    document.querySelector(".board-heading .muted").textContent = t.boardSubtitle;
    document.getElementById("refresh-button").textContent = t.refresh;
    document.querySelector("#admin-panel .eyebrow").textContent = t.teacherTools;
    document.querySelector("#admin-panel h2").textContent = t.approvals;
    document.getElementById("admin-refresh").textContent = t.refreshList;
    document.querySelector(".composer-card > .eyebrow").textContent = t.addBoard;
    document.querySelector(".composer-card h2").textContent = t.composerTitle;
    document.getElementById("post-content-label").textContent = t.messageLabel;
    document.getElementById("post-content").placeholder = t.postPlaceholder;
    document.getElementById("audience-hint").textContent = t.audienceHint;
    document.getElementById("location-summary").textContent = t.locationSummary;
    document.getElementById("location-help").textContent = t.locationHelp;
    document.getElementById("location-label").textContent = t.locationLabel;
    document.getElementById("footer-privacy").textContent = t.footerPrivacy;
    document.querySelector("#post-form button[type=submit]").innerHTML = `${t.postButton} <span aria-hidden="true">↗</span>`;
    document.getElementById("feed-title").textContent = t.recent;
    document.getElementById("all-posts-filter").textContent = t.allMessages;
    document.getElementById("my-posts-filter").textContent = t.myMessages;
    window.dispatchEvent(new CustomEvent("languagechange", { detail: { language: selected } }));
  }

  const languageSelect = document.getElementById("language-select");
  languageSelect.value = localStorage.getItem("ohanasikagawa-language") || "en";
  languageSelect.addEventListener("change", () => setLanguage(languageSelect.value));
  setLanguage(languageSelect.value);
  window.getMessage = (key) => translations[localStorage.getItem("ohanasikagawa-language") || "en"][key] || key;
})();
