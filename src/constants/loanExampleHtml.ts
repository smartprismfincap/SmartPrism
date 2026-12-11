export const LOAN_EXAMPLE_HTML = `<!DOCTYPE html>
<html>
<head>
    <title>Loan Information</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
        }
        h2 {
            color: #2c3e50;
        }
        table {
            border-collapse: collapse;
            width: 100%;
            margin-top: 20px;
        }
        th, td {
            border: 1px solid #ccc;
            padding: 8px;
            text-align: center;
        }
        th {
            background-color: #f4f4f4;
        }
    </style>
</head>
<body>
    <h2>Loan Term Limits</h2>
    <ul>
        <li>Minimum tenure for loan: 6 months</li>
        <li>Maximum tenure for loan: 5 years</li>
        <li>Maximum Annual Percentage Rate (APR): 48%</li>
    </ul>

    <h2>Example of a Loan</h2>
    <ul>
        <li>Requested Amount: Rs. 100000</li>
        <li>File Charge: Rs. 2000</li>
        <li>Disbursal: Rs. 98000</li>
        <li>Tenure: 36 months</li>
        <li>Rate of interest: 24%</li>
        <li>Total EMI payments: Rs. 1,41,228 (36 &times; Rs. 3,923)</li>
        <li>Total Interest: Rs. 43,228 (Interest + File Charge)</li>
        <li>Annual Percentage Rate (APR): 24%</li>
    </ul>

    <h2>Loan Repayment Schedule </h2>
    <table>
        <tr>
            <th>Month</th>
            <th>Principal</th>
            <th>Interest</th>
            <th>EMI</th>
            <th>Balance</th>
        </tr>

        <tr>
            <td>1</td>
            <td>1923</td>
            <td>2000</td>
            <td>3923</td>
            <td>98077</td>
        </tr>
    
        <tr>
            <td>2</td>
            <td>1962</td>
            <td>1962</td>
            <td>3923</td>
            <td>96115</td>
        </tr>
    
        <tr>
            <td>3</td>
            <td>2001</td>
            <td>1922</td>
            <td>3923</td>
            <td>94114</td>
        </tr>
    
        <tr>
            <td>4</td>
            <td>2041</td>
            <td>1882</td>
            <td>3923</td>
            <td>92073</td>
        </tr>
    
        <tr>
            <td>5</td>
            <td>2082</td>
            <td>1841</td>
            <td>3923</td>
            <td>89991</td>
        </tr>
    
        <tr>
            <td>6</td>
            <td>2123</td>
            <td>1800</td>
            <td>3923</td>
            <td>87868</td>
        </tr>
    
        <tr>
            <td>7</td>
            <td>2166</td>
            <td>1757</td>
            <td>3923</td>
            <td>85702</td>
        </tr>
    
        <tr>
            <td>8</td>
            <td>2209</td>
            <td>1714</td>
            <td>3923</td>
            <td>83493</td>
        </tr>
    
        <tr>
            <td>9</td>
            <td>2253</td>
            <td>1670</td>
            <td>3923</td>
            <td>81239</td>
        </tr>
    
        <tr>
            <td>10</td>
            <td>2299</td>
            <td>1625</td>
            <td>3923</td>
            <td>78941</td>
        </tr>
    
        <tr>
            <td>11</td>
            <td>2344</td>
            <td>1579</td>
            <td>3923</td>
            <td>76596</td>
        </tr>
    
        <tr>
            <td>12</td>
            <td>2391</td>
            <td>1532</td>
            <td>3923</td>
            <td>74205</td>
        </tr>
    
        <tr>
            <td>13</td>
            <td>2439</td>
            <td>1484</td>
            <td>3923</td>
            <td>71766</td>
        </tr>
    
        <tr>
            <td>14</td>
            <td>2488</td>
            <td>1435</td>
            <td>3923</td>
            <td>69278</td>
        </tr>
    
        <tr>
            <td>15</td>
            <td>2538</td>
            <td>1386</td>
            <td>3923</td>
            <td>66740</td>
        </tr>
    
        <tr>
            <td>16</td>
            <td>2588</td>
            <td>1335</td>
            <td>3923</td>
            <td>64151</td>
        </tr>
    
        <tr>
            <td>17</td>
            <td>2640</td>
            <td>1283</td>
            <td>3923</td>
            <td>61511</td>
        </tr>
    
        <tr>
            <td>18</td>
            <td>2693</td>
            <td>1230</td>
            <td>3923</td>
            <td>58818</td>
        </tr>
    
        <tr>
            <td>19</td>
            <td>2747</td>
            <td>1176</td>
            <td>3923</td>
            <td>56071</td>
        </tr>
    
        <tr>
            <td>20</td>
            <td>2802</td>
            <td>1121</td>
            <td>3923</td>
            <td>53269</td>
        </tr>
    
        <tr>
            <td>21</td>
            <td>2858</td>
            <td>1065</td>
            <td>3923</td>
            <td>50411</td>
        </tr>
    
        <tr>
            <td>22</td>
            <td>2915</td>
            <td>1008</td>
            <td>3923</td>
            <td>47496</td>
        </tr>
    
        <tr>
            <td>23</td>
            <td>2973</td>
            <td>950</td>
            <td>3923</td>
            <td>44523</td>
        </tr>
    
        <tr>
            <td>24</td>
            <td>3033</td>
            <td>890</td>
            <td>3923</td>
            <td>41490</td>
        </tr>
    
        <tr>
            <td>25</td>
            <td>3093</td>
            <td>830</td>
            <td>3923</td>
            <td>38397</td>
        </tr>
    
        <tr>
            <td>26</td>
            <td>3155</td>
            <td>768</td>
            <td>3923</td>
            <td>35241</td>
        </tr>
    
        <tr>
            <td>27</td>
            <td>3218</td>
            <td>705</td>
            <td>3923</td>
            <td>32023</td>
        </tr>
    
        <tr>
            <td>28</td>
            <td>3283</td>
            <td>640</td>
            <td>3923</td>
            <td>28740</td>
        </tr>
    
        <tr>
            <td>29</td>
            <td>3348</td>
            <td>575</td>
            <td>3923</td>
            <td>25391</td>
        </tr>
    
        <tr>
            <td>30</td>
            <td>3415</td>
            <td>508</td>
            <td>3923</td>
            <td>21976</td>
        </tr>
    
        <tr>
            <td>31</td>
            <td>3484</td>
            <td>440</td>
            <td>3923</td>
            <td>18492</td>
        </tr>
    
        <tr>
            <td>32</td>
            <td>3553</td>
            <td>370</td>
            <td>3923</td>
            <td>14939</td>
        </tr>
    
        <tr>
            <td>33</td>
            <td>3625</td>
            <td>299</td>
            <td>3923</td>
            <td>11314</td>
        </tr>
    
        <tr>
            <td>34</td>
            <td>3697</td>
            <td>226</td>
            <td>3923</td>
            <td>7617</td>
        </tr>
    
        <tr>
            <td>35</td>
            <td>3771</td>
            <td>152</td>
            <td>3923</td>
            <td>3846</td>
        </tr>
    
        <tr>
            <td>36</td>
            <td>3846</td>
            <td>77</td>
            <td>3923</td>
            <td>0</td>
        </tr>
    
    </table>
</body>
</html>`;
