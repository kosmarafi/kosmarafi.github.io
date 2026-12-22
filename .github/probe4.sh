set +e
node .github/evt.mjs 2>&1 | grep -v Experimental
