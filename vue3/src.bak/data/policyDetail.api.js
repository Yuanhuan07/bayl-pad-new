const mockData = {
  base: {
    // ===== base 自身字段（主险） =====
    shenguer: '李志强、李小丽',        // 身故受益人
    shengcuner: '李志强',             // 生存金受益人
    classCode: "L001",                 // 险种代码
    appf: "0",                         // 主/附险:0.主险;1.附加险
    appfName: "主险",                  // 主/附险名称（计算字段）
    policyNo: "P2023000123456",        // 保单号
    className: "终身寿险(分红型)",      // 险种名称
    classType: "寿险",                 // 险类
    status: "有效",                    // 保单状态
    issueDate: "2023-01-01",           // 生效日期
    isValid: "1",                      // 保单状态 用来计算失效保单与有效保单
    longinDicator: "1",                // 长/短险:1.长险;2.短险
    isSyFlag: "0",                     // 统计长险-当前已交保费时，isSyFlag=1也要统计到长险种中

    // ===== 计算字段 =====
    red: true,                         // 主险/附加险保额低于累计已交保费，已交保费增加红点（仅长险 && amt < payPrem）
    green: false,                      // 仅长险 && cashValue > payPrem

    // ===== relation =====
    relation: {
      insuredName: "张三",             // 被保险人
      ownerName: "李四",               // 投保人
      insuredCount: 1                  // 被保人个数
    },

    // ===== coverage =====
    coverage: {
      coveragePeriod: "终身",          // 保障期限
      cashValue: 95000,                // 现金价值
      amt: 100000,                     // 主险保额
      dividendAmt: 5000,               // 分红保额
      insuranceLiabily: "https://example.com/terms.pdf" // 查看保险条款
    },

    // ===== payment =====
    payment: {
      paytm: "20年",                   // 交费年限
      mayPrem: 200000,                 // 应交总保费
      curBllngPrem: 10000,             // 期交保费
      payPrem: 120000,                 // 已交保费合计
      payPeriod: 12,                   // 已交保费期数
      notPayPeriod: 8,                 // 剩余交费期数
      setCode: "年交",                 // 交费频率
      notPayPrem: 80000                // 未来应交保费
    },

    // ===== loan =====
    loan: {
      extLoanAmt: 0,                   // 保单欠款
      extPadAmt: 0,                    // 垫交本息
      loanType: "贷款",                // 贷款，续贷
      isExtend: "0",                   // 0贷款，1续贷 未尝
      interest: 3200,                  // 贷款预计到期利息
      isLoan: "1",                     // 可贷款信息
      authFlag: "0",                   // 需贷款授权保单
      padDt: "2024-05-01",             // 垫交日期
      cust: "李四",                    // 交款人
      padAmt: 0,                       // 垫交金额
      padRate: 0.05,                   // 垫交利率
      csMaxLoanAmt: 80000,             // 最高可贷款金额
      csBegLoanDateTime: "2026-12-01", // 测算起期
      csEndLoanDateTime: "2027-12-01", // 测算终期
      csNewRate: 0.048,                // 测算利率
      csInterest: 3840,                // 测算预计到期利息
      loanAmountAndRate: 50000,        // tabs 当前贷款本息未还
      loanAmount: 48000,               // tabs 当前贷款未还本金
      loanRate: 2000,                  // tabs 当前贷款未还利息
      isHkFlag: "1",                   // 是否存在未偿贷款(包含续贷)1是0否
      maxLoanAmt: 80000,               // 可贷款金额 / 续贷金额
      isExternal: "0",                 // 是否逾期
      allAmount: 50000,                // 当前贷款本息未还
      amount: 48000,                   // 当前贷款未还本金
      extendAmount: 0,                 // 当前续贷未还本金
      repRateAmount: 2000,             // 当前贷款未还利息
      extendRepRateAmount: 0,          // 当前续贷未还利息
      canLoan: true,                   // 是否支持贷款测算
      beginDate: "2026-12-01",         // 贷款起期
      endDate: "2027-12-01",           // 贷款终期
      rate: 0.048,                     // 贷款利率
      externalDays: 0,                 // 逾期天数
      externalRate: 0.0005,            // 逾期利率
      externalRateAmount: 0,           // 逾期利息
      inRateAmount: 3840,              // 贷款到期利息
      hasLoan: "1",                    // 有无贷款记录 1 是 0 否
      noLondesc: "",                   // 贷款测算不符合原因
      extendBeginDate: "",             // 续贷起期
      extendRate: 0,                   // 续贷利率
      extendExternalRate: 0,           // 续贷逾期利率
      extendEndDate: "",               // 续贷终期
      extendInRateAmount: 0,           // 续贷利息
      extendExternalRateAmount: 0      // 续贷逾期利息
    },

    // ===== claim =====
    claim: {
      payAmount: 5000,                 // 责任赔付金额
      deductedAmount: 200,             // 扣除费用
      realPayAmount: 4800,             // 责任实付金额
      hasClaim: "1",                   // 有无理赔记录（实付>0）：1.有;0.无
      lipeishifu: "0"                  // 理赔实付
    },

    // ===== income =====
    income: {
      yilinfjfj: 0,                    // 已领给付金
      receivedSumPaidAmt: 3000,        // 当前已申请给付金
      futureSumPaidAmt: 20000,         // 未来可申请给付金
      scjAcctAmt: 15000,               // 当前生存金账户余额
      hlAcctAmt: 5000,                 // 当前红利账户余额
      wnxAcctAmt: 0,                   // 当前万能险账户余额
      tlxAcctAmt: 0,                   // 当前投连险估算账户余额
      receivableSumPaidAmt: 1000,      // 当前可申请给付金
      distributedSumPaidAmt: 2500,     // 当前已派发金额
      receivedList: [{ id: "R1", amount: 3000, date: "2025-06-01" }],    // 已申请给付金列表
      receivableList: [{ id: "A1", amount: 1000, date: "2026-12-15" }],  // 可申请给付金列表
      futureList: [{ id: "F1", amount: 20000, date: "2030-01-01" }],     // 未来给付金列表
      distributedList: [{ id: "D1", amount: 2500, date: "2025-07-01" }]  // 已派发列表
    },

    // ===== surr =====
    surr: {
      endtype: "退保",                 // 终止类型：退保、犹豫期撤退
      holderUnpaidAmt: 1000,           // 投保人待领取给付金
      otherUnpaidAmt: 500,             // 其他资格人待领取给付金
      actsrdamt: 96000,                // 退保合计
      sjTbAmt: 95000,                  // 实际退保金额
      canSurr: true,                   // 是否支持退保金测算
      allamount: 1,                    // 原份数
      payHZ: "年交",                   // 交费频率
      lstLosDt: "",                    // 最近挂失日期
      tbamt: 95000,                    // 退保净额
      advPyaAmt: 0,                    // 预交保费
      zrqq: "2023-01-01",              // 责任起期
      payTM: "20年",                   // 交费年限
      spreads: 0.01,                   // 利差
      nextPayDate: "2027-01-01",       // 下次交费日期
      payType: "银行转账",              // 交费方式
      trans_loan_amt: 0,               // 暂存金额
      retAmt: 90000,                   // 退保金
      redAdm: 5000,                    // 红利
      tsredAmt: 0,                     // 特殊红利（元）
      dkAmt: 0,                        // 抵扣费用
      taxAmt: 0,                       // 税额
      tsAmount: 0,                     // 退税金
      hvpickamt: 0,                    // 已部分提取金额
      subAmt: 0,                       // 工本费
      oweloanamt: 50000,               // 未偿还贷款本息
      owepadamt: 0,                    // 未偿还垫交本息
      allpayamt: 120000,               // 累计缴费
      surrHeJi: "95500.00",            // (sjTbAmt + otherUnpaidAmt).toFixed(2)
      daikuanbenxi: "50000.00"         // 贷款本息
    },

    // ===== reinst =====
    reinst: {
      canReinst: true,                 // 是否支持复效测算
      invdate: "2025-03-01",           // 失效时间
      realAmount: 12000,               // 实际复效金额合计
      jfamount: 10000,                 // 复效金额
      realRateAmount: 2000,            // 实际复效利息
      rateAmount: 2500,                // 复效利息
      discountRateAmount: 500,         // 优惠复效利息
      period: 2,                       // 复效期数
      bllngAmnt: 10000,                // 期交保费
      revrate: 0.05,                   // 复效利率
      noReinstdesc: "",                // 复效测算不符合原因
      isReinst: "1"                    // 复效测算信息
    },

    // ===== other =====
    other: {
      amjMainPolicyNo: "P2023000123456", // 爱满家主单保单号
      amjRiderPolicyNo: "P2023000123457" // 爱满家从单保单号
    },

    // ===== 附加险列表（每项也是 { base: {...} } 结构） =====
    additionalInsuranceList: [
      // ---------- 附加险 1：附加住院医疗 ----------
      {
        base: {
          shenguer: '李志强、李小丽',    // 身故受益人
          shengcuner: '李志强',          // 生存金受益人
          classCode: "A101",             // 险种代码
          appf: "1",                     // 主/附险:0.主险;1.附加险
          appfName: "附加险",            // 主/附险名称（计算字段）
          policyNo: "P2023000123456-01",  // 保单号（附加险保单号）
          className: "附加住院医疗保险",  // 险种名称
          classType: "健康险",           // 险类
          status: "有效",                // 保单状态
          issueDate: "2023-01-01",       // 生效日期
          isValid: "1",                  // 保单状态（有效/失效）
          longinDicator: "2",            // 长/短险:1.长险;2.短险
          isSyFlag: "0",                 // 统计长险已交保费时，isSyFlag=1 也要统计到长险种中

          red: false,                    // 短险不展示预警
          green: false,                  // 短险不展示预警

          relation: {
            insuredName: "张三",         // 被保险人
            ownerName: "李四",           // 投保人
            insuredCount: 1              // 被保人个数
          },
          coverage: {
            coveragePeriod: "1年",       // 保障期限
            cashValue: 0,                // 现金价值（医疗险无现金价值）
            amt: 50000,                  // 主险保额
            dividendAmt: 0,              // 分红保额
            insuranceLiabily: "https://example.com/terms-a101.pdf" // 查看保险条款
          },
          payment: {
            paytm: "1年",                // 交费年限
            mayPrem: 1200,               // 应交总保费
            curBllngPrem: 1200,          // 期交保费
            payPrem: 1200,               // 已交保费合计
            payPeriod: 1,                // 已交保费期数
            notPayPeriod: 0,             // 剩余交费期数
            setCode: "年交",             // 交费频率
            notPayPrem: 0                // 未来应交保费
          },
          loan: {
            extLoanAmt: 0,               // 保单欠款
            extPadAmt: 0,                // 垫交本息
            loanType: "",                // 贷款，续贷
            isExtend: "0",               // 0贷款，1续贷 未尝
            interest: 0,                 // 贷款预计到期利息
            isLoan: "0",                 // 可贷款信息（附加短险不可贷）
            authFlag: "0",               // 需贷款授权保单
            padDt: "",                   // 垫交日期
            cust: "",                    // 交款人
            padAmt: 0,                   // 垫交金额
            padRate: 0,                  // 垫交利率
            csMaxLoanAmt: 0,             // 最高可贷款金额
            csBegLoanDateTime: "",       // 测算起期
            csEndLoanDateTime: "",       // 测算终期
            csNewRate: 0,                // 测算利率
            csInterest: 0,               // 测算预计到期利息
            loanAmountAndRate: 0,        // tabs 当前贷款本息未还
            loanAmount: 0,               // tabs 当前贷款未还本金
            loanRate: 0,                 // tabs 当前贷款未还利息
            isHkFlag: "0",               // 是否存在未偿贷款(包含续贷)1是0否
            maxLoanAmt: 0,               // 可贷款金额 / 续贷金额
            isExternal: "0",             // 是否逾期
            allAmount: 0,                // 当前贷款本息未还
            amount: 0,                   // 当前贷款未还本金
            extendAmount: 0,             // 当前续贷未还本金
            repRateAmount: 0,            // 当前贷款未还利息
            extendRepRateAmount: 0,      // 当前续贷未还利息
            canLoan: false,              // 是否支持贷款测算
            beginDate: "",               // 贷款起期
            endDate: "",                 // 贷款终期
            rate: 0,                     // 贷款利率
            externalDays: 0,             // 逾期天数
            externalRate: 0,             // 逾期利率
            externalRateAmount: 0,       // 逾期利息
            inRateAmount: 0,             // 贷款到期利息
            hasLoan: "0",                // 有无贷款记录 1 是 0 否
            noLondesc: "附加短险不支持贷款", // 贷款测算不符合原因
            extendBeginDate: "",         // 续贷起期
            extendRate: 0,               // 续贷利率
            extendExternalRate: 0,       // 续贷逾期利率
            extendEndDate: "",           // 续贷终期
            extendInRateAmount: 0,       // 续贷利息
            extendExternalRateAmount: 0  // 续贷逾期利息
          },
          claim: {
            payAmount: 0,                // 责任赔付金额
            deductedAmount: 0,           // 扣除费用
            realPayAmount: 0,            // 责任实付金额
            hasClaim: "0",               // 有无理赔记录（实付>0）：1.有;0.无
            lipeishifu: "0"              // 理赔实付
          },
          income: {
            yilinfjfj: 0,                // 已领给付金
            receivedSumPaidAmt: 0,       // 当前已申请给付金
            futureSumPaidAmt: 0,         // 未来可申请给付金
            scjAcctAmt: 0,               // 当前生存金账户余额
            hlAcctAmt: 0,                // 当前红利账户余额
            wnxAcctAmt: 0,               // 当前万能险账户余额
            tlxAcctAmt: 0,               // 当前投连险估算账户余额
            receivableSumPaidAmt: 0,     // 当前可申请给付金
            distributedSumPaidAmt: 0,    // 当前已派发金额
            receivedList: [],            // 已申请给付金列表
            receivableList: [],          // 可申请给付金列表
            futureList: [],              // 未来给付金列表
            distributedList: []          // 已派发列表
          },
          surr: {
            endtype: "",                 // 终止类型：退保、犹豫期撤退
            holderUnpaidAmt: 0,          // 投保人待领取给付金
            otherUnpaidAmt: 0,           // 其他资格人待领取给付金
            actsrdamt: 0,                // 退保合计
            sjTbAmt: 0,                  // 实际退保金额
            canSurr: false,              // 是否支持退保金测算（短险无现金价值）
            allamount: 1,                // 原份数
            payHZ: "年交",               // 交费频率
            lstLosDt: "",                // 最近挂失日期
            tbamt: 0,                    // 退保净额
            advPyaAmt: 0,                // 预交保费
            zrqq: "2023-01-01",          // 责任起期
            payTM: "1年",                // 交费年限
            spreads: 0,                  // 利差
            nextPayDate: "",             // 下次交费日期
            payType: "银行转账",          // 交费方式
            trans_loan_amt: 0,           // 暂存金额
            retAmt: 0,                   // 退保金
            redAdm: 0,                   // 红利
            tsredAmt: 0,                 // 特殊红利（元）
            dkAmt: 0,                    // 抵扣费用
            taxAmt: 0,                   // 税额
            tsAmount: 0,                 // 退税金
            hvpickamt: 0,                // 已部分提取金额
            subAmt: 0,                   // 工本费
            oweloanamt: 0,               // 未偿还贷款本息
            owepadamt: 0,                // 未偿还垫交本息
            allpayamt: 1200,             // 累计缴费
            surrHeJi: "0.00",            // (sjTbAmt + otherUnpaidAmt).toFixed(2)
            daikuanbenxi: "0.00"         // 贷款本息
          },
          reinst: {
            canReinst: false,            // 是否支持复效测算
            invdate: "",                 // 失效时间
            realAmount: 0,               // 实际复效金额合计
            jfamount: 0,                 // 复效金额
            realRateAmount: 0,           // 实际复效利息
            rateAmount: 0,               // 复效利息
            discountRateAmount: 0,       // 优惠复效利息
            period: 0,                   // 复效期数
            bllngAmnt: 1200,             // 期交保费
            revrate: 0,                  // 复效利率
            noReinstdesc: "附加短险不支持复效测算", // 复效测算不符合原因
            isReinst: "0"                // 复效测算信息
          },
          other: {
            amjMainPolicyNo: "P2023000123456", // 爱满家主单保单号
            amjRiderPolicyNo: "P2023000123457" // 爱满家从单保单号
          },
          // 附加险自身也带附加险列表（通常为空）
          additionalInsuranceList: []
        }
      },

      // ---------- 附加险 2：附加意外伤害 ----------
      {
        base: {
          shenguer: '李志强、李小丽',    // 身故受益人
          shengcuner: '李志强',          // 生存金受益人
          classCode: "A102",             // 险种代码
          appf: "1",                     // 主/附险:0.主险;1.附加险
          appfName: "附加险",            // 主/附险名称（计算字段）
          policyNo: "P2023000123456-02",  // 保单号（附加险保单号）
          className: "附加意外伤害保险",  // 险种名称
          classType: "意外险",           // 险类
          status: "有效",                // 保单状态
          issueDate: "2023-01-01",       // 生效日期
          isValid: "1",                  // 保单状态（有效/失效）
          longinDicator: "2",            // 长/短险:1.长险;2.短险
          isSyFlag: "0",                 // 统计长险已交保费时，isSyFlag=1 也要统计到长险种中

          red: false,                    // 短险不展示预警
          green: false,                  // 短险不展示预警

          relation: {
            insuredName: "张三",         // 被保险人
            ownerName: "李四",           // 投保人
            insuredCount: 1              // 被保人个数
          },
          coverage: {
            coveragePeriod: "1年",       // 保障期限
            cashValue: 0,                // 现金价值
            amt: 200000,                 // 主险保额
            dividendAmt: 0,              // 分红保额
            insuranceLiabily: "https://example.com/terms-a102.pdf" // 查看保险条款
          },
          payment: {
            paytm: "1年",                // 交费年限
            mayPrem: 600,                // 应交总保费
            curBllngPrem: 600,           // 期交保费
            payPrem: 600,                // 已交保费合计
            payPeriod: 1,                // 已交保费期数
            notPayPeriod: 0,             // 剩余交费期数
            setCode: "年交",             // 交费频率
            notPayPrem: 0                // 未来应交保费
          },
          loan: {
            extLoanAmt: 0,               // 保单欠款
            extPadAmt: 0,                // 垫交本息
            loanType: "",                // 贷款，续贷
            isExtend: "0",               // 0贷款，1续贷 未尝
            interest: 0,                 // 贷款预计到期利息
            isLoan: "0",                 // 可贷款信息
            authFlag: "0",               // 需贷款授权保单
            padDt: "",                   // 垫交日期
            cust: "",                    // 交款人
            padAmt: 0,                   // 垫交金额
            padRate: 0,                  // 垫交利率
            csMaxLoanAmt: 0,             // 最高可贷款金额
            csBegLoanDateTime: "",       // 测算起期
            csEndLoanDateTime: "",       // 测算终期
            csNewRate: 0,                // 测算利率
            csInterest: 0,               // 测算预计到期利息
            loanAmountAndRate: 0,        // tabs 当前贷款本息未还
            loanAmount: 0,               // tabs 当前贷款未还本金
            loanRate: 0,                 // tabs 当前贷款未还利息
            isHkFlag: "0",               // 是否存在未偿贷款(包含续贷)1是0否
            maxLoanAmt: 0,               // 可贷款金额 / 续贷金额
            isExternal: "0",             // 是否逾期
            allAmount: 0,                // 当前贷款本息未还
            amount: 0,                   // 当前贷款未还本金
            extendAmount: 0,             // 当前续贷未还本金
            repRateAmount: 0,            // 当前贷款未还利息
            extendRepRateAmount: 0,      // 当前续贷未还利息
            canLoan: false,              // 是否支持贷款测算
            beginDate: "",               // 贷款起期
            endDate: "",                 // 贷款终期
            rate: 0,                     // 贷款利率
            externalDays: 0,             // 逾期天数
            externalRate: 0,             // 逾期利率
            externalRateAmount: 0,       // 逾期利息
            inRateAmount: 0,             // 贷款到期利息
            hasLoan: "0",                // 有无贷款记录 1 是 0 否
            noLondesc: "附加短险不支持贷款", // 贷款测算不符合原因
            extendBeginDate: "",         // 续贷起期
            extendRate: 0,               // 续贷利率
            extendExternalRate: 0,       // 续贷逾期利率
            extendEndDate: "",           // 续贷终期
            extendInRateAmount: 0,       // 续贷利息
            extendExternalRateAmount: 0  // 续贷逾期利息
          },
          claim: {
            payAmount: 0,                // 责任赔付金额
            deductedAmount: 0,           // 扣除费用
            realPayAmount: 0,            // 责任实付金额
            hasClaim: "0",               // 有无理赔记录（实付>0）：1.有;0.无
            lipeishifu: "0"              // 理赔实付
          },
          income: {
            yilinfjfj: 0,                // 已领给付金
            receivedSumPaidAmt: 0,       // 当前已申请给付金
            futureSumPaidAmt: 0,         // 未来可申请给付金
            scjAcctAmt: 0,               // 当前生存金账户余额
            hlAcctAmt: 0,                // 当前红利账户余额
            wnxAcctAmt: 0,               // 当前万能险账户余额
            tlxAcctAmt: 0,               // 当前投连险估算账户余额
            receivableSumPaidAmt: 0,     // 当前可申请给付金
            distributedSumPaidAmt: 0,    // 当前已派发金额
            receivedList: [],            // 已申请给付金列表
            receivableList: [],          // 可申请给付金列表
            futureList: [],              // 未来给付金列表
            distributedList: []          // 已派发列表
          },
          surr: {
            endtype: "",                 // 终止类型：退保、犹豫期撤退
            holderUnpaidAmt: 0,          // 投保人待领取给付金
            otherUnpaidAmt: 0,           // 其他资格人待领取给付金
            actsrdamt: 0,                // 退保合计
            sjTbAmt: 0,                  // 实际退保金额
            canSurr: false,              // 是否支持退保金测算
            allamount: 1,                // 原份数
            payHZ: "年交",               // 交费频率
            lstLosDt: "",                // 最近挂失日期
            tbamt: 0,                    // 退保净额
            advPyaAmt: 0,                // 预交保费
            zrqq: "2023-01-01",          // 责任起期
            payTM: "1年",                // 交费年限
            spreads: 0,                  // 利差
            nextPayDate: "",             // 下次交费日期
            payType: "银行转账",          // 交费方式
            trans_loan_amt: 0,           // 暂存金额
            retAmt: 0,                   // 退保金
            redAdm: 0,                   // 红利
            tsredAmt: 0,                 // 特殊红利（元）
            dkAmt: 0,                    // 抵扣费用
            taxAmt: 0,                   // 税额
            tsAmount: 0,                 // 退税金
            hvpickamt: 0,                // 已部分提取金额
            subAmt: 0,                   // 工本费
            oweloanamt: 0,               // 未偿还贷款本息
            owepadamt: 0,                // 未偿还垫交本息
            allpayamt: 600,              // 累计缴费
            surrHeJi: "0.00",            // (sjTbAmt + otherUnpaidAmt).toFixed(2)
            daikuanbenxi: "0.00"         // 贷款本息
          },
          reinst: {
            canReinst: false,            // 是否支持复效测算
            invdate: "",                 // 失效时间
            realAmount: 0,               // 实际复效金额合计
            jfamount: 0,                 // 复效金额
            realRateAmount: 0,           // 实际复效利息
            rateAmount: 0,               // 复效利息
            discountRateAmount: 0,       // 优惠复效利息
            period: 0,                   // 复效期数
            bllngAmnt: 600,              // 期交保费
            revrate: 0,                  // 复效利率
            noReinstdesc: "附加短险不支持复效测算", // 复效测算不符合原因
            isReinst: "0"                // 复效测算信息
          },
          other: {
            amjMainPolicyNo: "P2023000123456", // 爱满家主单保单号
            amjRiderPolicyNo: "P2023000123457" // 爱满家从单保单号
          },
          // 附加险自身也带附加险列表（通常为空）
          additionalInsuranceList: []
        }
      }
    ]
  }
};

export default mockData;