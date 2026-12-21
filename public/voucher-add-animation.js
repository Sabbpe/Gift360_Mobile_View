
      (function () {
        const cartShell = document.getElementById("cartShell");
        const streaks = document.getElementById("streaks");
        const voucherDrop = document.getElementById("voucherDrop");
        const message = document.getElementById("message");
        const messageUnderline = document.getElementById("messageUnderline");
        let timers = [];

        function clearTimers() {
          timers.forEach(window.clearTimeout);
          timers = [];
        }

        function resetAnimation() {
          cartShell.className = "cart-shell";
          streaks.className = "streaks";
          voucherDrop.className = "voucher-drop";
          message.className = "message";
          messageUnderline.className = "message-underline";
        }

        window.triggerVoucherAnimation = function triggerVoucherAnimation() {
          clearTimers();
          resetAnimation();

          timers.push(
            window.setTimeout(() => {
              cartShell.className = "cart-shell state-2";
              streaks.className = "streaks active";
            }, 400)
          );

          timers.push(
            window.setTimeout(() => {
              cartShell.className = "cart-shell state-3";
              voucherDrop.className = "voucher-drop active";
              message.className = "message visible";
            }, 1000)
          );

          timers.push(
            window.setTimeout(() => {
              cartShell.className = "cart-shell state-4";
              messageUnderline.className = "message-underline visible";
            }, 1800)
          );
        };
      })();
      document.querySelector(".demo-button")?.addEventListener("click", () => window.triggerVoucherAnimation());
